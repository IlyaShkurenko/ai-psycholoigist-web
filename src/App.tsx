import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  analyzeMessages,
  clearSession,
  createSession,
  disconnectSession,
  getMessages,
  listChats,
  startQrAuthentication,
  submitCode,
  submitPassword,
  submitPhoneNumber,
} from "./api";
import { BottomSheet } from "./components/BottomSheet";
import { ChatList } from "./components/ChatList";
import { ChatView } from "./components/ChatView";
import { ConsentModal } from "./components/ConsentModal";
import { LoginModal } from "./components/LoginModal";
import { ResultPanel } from "./components/ResultPanel";
import { useSessionSocket } from "./hooks/useSessionSocket";
import type {
  AnalysisConfig,
  AnalysisMode,
  AnalysisResult,
  AuthState,
  ChatMessage,
  ChatSummary,
  TdlibEvent,
} from "./types";

const defaultConfig: AnalysisConfig = {
  theme: "",
  behaviorPatterns: ["Push-pull dynamic", "Boundary testing"],
  focus: ["Manipulations", "Aggression", "Abuse", "Ignore"],
  goal: "",
  helpMeToggles: ["Warn me when I spam"],
  helpMeText: "",
};

interface PendingAnalysis {
  mode: AnalysisMode;
  chatId: number;
}

export default function App(): JSX.Element {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [authState, setAuthState] = useState<AuthState>("wait_phone_number");
  const [qrLink, setQrLink] = useState<string | undefined>(undefined);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [oldestMessageId, setOldestMessageId] = useState<number | undefined>(undefined);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<number>>(new Set());

  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>("last300");
  const [analysisConfig, setAnalysisConfig] = useState<AnalysisConfig>(defaultConfig);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const [isBusy, setIsBusy] = useState(false);

  const [consentOpen, setConsentOpen] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const [allowStorageOption, setAllowStorageOption] = useState(false);
  const pendingAnalysisRef = useRef<PendingAnalysis | null>(null);

  const selectedChat = useMemo(
    () => chats.find((chat) => chat.id === selectedChatId) ?? null,
    [chats, selectedChatId],
  );

  const handleTdlibEvent = useCallback(
    (event: TdlibEvent) => {
      if (event.type === "auth_state") {
        const payload = event.payload as { authState?: AuthState; qrLink?: string; status?: string };
        if (payload.authState) {
          setAuthState(payload.authState);
          setQrLink(payload.qrLink);
          if (payload.authState === "ready") {
            setStatusMessage("Telegram connected");
            setQrLink(undefined);
          }
        }
        return;
      }

      if (event.type === "chats_updated") {
        const payload = event.payload as { chats?: ChatSummary[] };
        if (payload.chats) {
          setChats(payload.chats);
        }
        return;
      }

      if (event.type === "message_received") {
        const payload = event.payload as { chatId?: number; message?: ChatMessage };
        if (!payload.message || payload.chatId !== selectedChatId) {
          return;
        }
        setMessages((current) => {
          if (current.some((item) => item.id === payload.message!.id)) {
            return current;
          }
          return [...current, payload.message!].sort((a, b) => a.timestamp - b.timestamp);
        });
        return;
      }

      if (event.type === "errors") {
        const payload = event.payload as { message?: string };
        setStatusMessage(payload.message ?? "Telegram error");
      }
    },
    [selectedChatId],
  );

  const handleSocketError = useCallback((message: string) => {
    setStatusMessage(message);
  }, []);

  useSessionSocket(sessionId, handleTdlibEvent, handleSocketError);

  useEffect(() => {
    if (!sessionId || authState !== "ready") {
      return;
    }

    void (async () => {
      try {
        const nextChats = await listChats(sessionId);
        setChats(nextChats);
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Failed to load chats");
      }
    })();
  }, [sessionId, authState]);

  const connectTelegram = async (): Promise<void> => {
    setIsBusy(true);
    setStatusMessage(null);
    try {
      const created = await createSession();
      setSessionId(created.sessionId);
      setAuthState(created.authState);
      setQrLink(undefined);
      setChats([]);
      setMessages([]);
      setSelectedChatId(null);
      setAnalysisResult(null);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to create session");
    } finally {
      setIsBusy(false);
    }
  };

  const disconnectTelegram = async (): Promise<void> => {
    if (!sessionId) {
      return;
    }
    setIsBusy(true);
    try {
      await disconnectSession(sessionId);
      resetLocalState();
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to disconnect");
    } finally {
      setIsBusy(false);
    }
  };

  const clearSessionData = async (): Promise<void> => {
    if (!sessionId) {
      return;
    }
    setIsBusy(true);
    try {
      await clearSession(sessionId);
      resetLocalState();
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to clear session");
    } finally {
      setIsBusy(false);
    }
  };

  function resetLocalState(): void {
    setSessionId(null);
    setAuthState("wait_phone_number");
    setQrLink(undefined);
    setChats([]);
    setSelectedChatId(null);
    setMessages([]);
    setOldestMessageId(undefined);
    setHasMoreMessages(false);
    setSelectedMessageIds(new Set());
    setAnalysisResult(null);
    setStatusMessage("Session closed");
    setHasConsent(false);
    setAllowStorageOption(false);
  }

  const handleSubmitPhone = async (phone: string): Promise<void> => {
    if (!sessionId) {
      return;
    }
    setIsBusy(true);
    try {
      const result = await submitPhoneNumber(sessionId, phone);
      setAuthState(result.authState);
      setQrLink(undefined);
      setStatusMessage("Code sent. Check Telegram/SMS.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Phone submission failed");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmitCode = async (code: string): Promise<void> => {
    if (!sessionId) {
      return;
    }
    setIsBusy(true);
    try {
      const result = await submitCode(sessionId, code);
      setAuthState(result.authState);
      setQrLink(undefined);
      setStatusMessage("Code submitted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Code submission failed");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmitPassword = async (password: string): Promise<void> => {
    if (!sessionId) {
      return;
    }
    setIsBusy(true);
    try {
      const result = await submitPassword(sessionId, password);
      setAuthState(result.authState);
      setQrLink(undefined);
      setStatusMessage("Password submitted.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Password submission failed");
    } finally {
      setIsBusy(false);
    }
  };

  const handleStartQrAuth = async (): Promise<void> => {
    if (!sessionId) {
      return;
    }
    setIsBusy(true);
    try {
      const result = await startQrAuthentication(sessionId);
      setAuthState(result.authState);
      setQrLink(result.qrLink);
      setStatusMessage("Scan QR in Telegram app.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "QR auth start failed");
    } finally {
      setIsBusy(false);
    }
  };

  const loadChat = async (chatId: number): Promise<void> => {
    if (!sessionId) {
      return;
    }
    setSelectedChatId(chatId);
    setSelectedMessageIds(new Set());
    setIsBusy(true);
    try {
      const batch = await getMessages(sessionId, chatId, 60);
      const sorted = [...batch].sort((a, b) => a.timestamp - b.timestamp);
      setMessages(sorted);
      setOldestMessageId(sorted[0]?.id);
      setHasMoreMessages(batch.length >= 60);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to load messages");
    } finally {
      setIsBusy(false);
    }
  };

  const loadOlderMessages = async (): Promise<void> => {
    if (!sessionId || !selectedChatId || !oldestMessageId) {
      return;
    }

    setIsBusy(true);
    try {
      const batch = await getMessages(sessionId, selectedChatId, 60, oldestMessageId);
      if (batch.length === 0) {
        setHasMoreMessages(false);
        return;
      }

      const merged = [...batch, ...messages];
      const deduped = new Map<number, ChatMessage>();
      for (const message of merged) {
        deduped.set(message.id, message);
      }
      const next = [...deduped.values()].sort((a, b) => a.timestamp - b.timestamp);
      setMessages(next);
      setOldestMessageId(next[0]?.id);
      if (batch.length < 60) {
        setHasMoreMessages(false);
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to load older messages");
    } finally {
      setIsBusy(false);
    }
  };

  const toggleMessageSelection = (messageId: number): void => {
    setSelectedMessageIds((current) => {
      const next = new Set(current);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  };

  const runAnalysis = async (mode: AnalysisMode, chatId: number): Promise<void> => {
    if (!sessionId) {
      return;
    }

    const selection =
      mode === "selected"
        ? { messageIds: [...selectedMessageIds] }
        : mode === "range"
          ? {
              startTs: new Date(rangeStart).getTime(),
              endTs: new Date(rangeEnd).getTime(),
            }
          : undefined;

    if (mode === "selected" && (!selection?.messageIds || selection.messageIds.length === 0)) {
      setStatusMessage("Select at least one message.");
      return;
    }

    if (
      mode === "range" &&
      (!selection?.startTs || !selection.endTs || Number.isNaN(selection.startTs) || Number.isNaN(selection.endTs))
    ) {
      setStatusMessage("Set valid date range for range mode.");
      return;
    }

    setIsBusy(true);
    setStatusMessage("Analyzing selected messages...");

    try {
      const result = await analyzeMessages({
        sessionId,
        chatId,
        mode,
        config: analysisConfig,
        selection,
      });
      setAnalysisResult(result);
      setStatusMessage(
        allowStorageOption
          ? "Analysis complete. Optional storage preference is captured but message storage remains disabled in MVP."
          : "Analysis complete.",
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Analysis failed");
    } finally {
      setIsBusy(false);
    }
  };

  const attemptAnalysis = (mode: AnalysisMode, chatId: number): void => {
    setAnalysisMode(mode);
    if (!hasConsent) {
      pendingAnalysisRef.current = { mode, chatId };
      setConsentOpen(true);
      return;
    }

    void runAnalysis(mode, chatId);
  };

  const handleSheetSend = (): void => {
    if (!selectedChatId) {
      setStatusMessage("Select a chat first.");
      return;
    }
    attemptAnalysis(analysisMode, selectedChatId);
  };

  const handleConsentAccept = (allowStorage: boolean): void => {
    setHasConsent(true);
    setAllowStorageOption(allowStorage);
    setConsentOpen(false);

    const pending = pendingAnalysisRef.current;
    if (pending) {
      pendingAnalysisRef.current = null;
      void runAnalysis(pending.mode, pending.chatId);
    }
  };

  const handleConsentCancel = (): void => {
    pendingAnalysisRef.current = null;
    setConsentOpen(false);
    setStatusMessage("Consent is required before analysis.");
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <h1>Telegram Chat Analyzer</h1>
        {sessionId ? (
          <div className="top-actions">
            <button type="button" className="secondary" onClick={disconnectTelegram} disabled={isBusy}>
              Disconnect Telegram
            </button>
            <button type="button" className="secondary" onClick={clearSessionData} disabled={isBusy}>
              Clear session data
            </button>
          </div>
        ) : null}
      </header>

      {!sessionId ? (
        <main className="home-panel panel">
          <h2>Analyze Telegram dialogs safely</h2>
          <p className="muted">We send only messages you select for analysis.</p>
          <button type="button" onClick={connectTelegram} disabled={isBusy}>
            {isBusy ? "Connecting..." : "Connect Telegram"}
          </button>
        </main>
      ) : (
        <main className="workspace-grid">
          <ChatList
            chats={chats}
            selectedChatId={selectedChatId}
            onSelectChat={(chatId) => {
              void loadChat(chatId);
            }}
            onAnalyzeLast300={(chatId) => attemptAnalysis("last300", chatId)}
            disabled={isBusy}
          />

          <ChatView
            chat={selectedChat}
            messages={messages}
            selectedMessageIds={selectedMessageIds}
            hasMore={hasMoreMessages}
            loading={isBusy}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            onRangeStartChange={setRangeStart}
            onRangeEndChange={setRangeEnd}
            onToggleMessageSelection={toggleMessageSelection}
            onLoadOlder={() => {
              void loadOlderMessages();
            }}
            onAnalyzeSelected={() => {
              if (selectedChatId) {
                attemptAnalysis("selected", selectedChatId);
              }
            }}
            onAnalyzeRange={() => {
              if (selectedChatId) {
                attemptAnalysis("range", selectedChatId);
              }
            }}
            onAnalyzeLast300={() => {
              if (selectedChatId) {
                attemptAnalysis("last300", selectedChatId);
              }
            }}
          />

          <ResultPanel result={analysisResult} />

          <BottomSheet
            config={analysisConfig}
            mode={analysisMode}
            loading={isBusy}
            onChangeConfig={setAnalysisConfig}
            onChangeMode={setAnalysisMode}
            onSend={handleSheetSend}
          />
        </main>
      )}

      {statusMessage ? <p className="status-banner">{statusMessage}</p> : null}

      <LoginModal
        open={Boolean(sessionId) && authState !== "ready"}
        authState={authState}
        qrLink={qrLink}
        statusMessage={statusMessage}
        loading={isBusy}
        onSubmitPhone={handleSubmitPhone}
        onStartQr={handleStartQrAuth}
        onSubmitCode={handleSubmitCode}
        onSubmitPassword={handleSubmitPassword}
      />

      <ConsentModal open={consentOpen} onAccept={handleConsentAccept} onCancel={handleConsentCancel} />
    </div>
  );
}
