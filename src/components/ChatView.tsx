import type { ChatMessage, ChatSummary } from "../types";

interface ChatViewProps {
  chat: ChatSummary | null;
  messages: ChatMessage[];
  selectedMessageIds: Set<number>;
  hasMore: boolean;
  loading: boolean;
  rangeStart: string;
  rangeEnd: string;
  onRangeStartChange: (value: string) => void;
  onRangeEndChange: (value: string) => void;
  onToggleMessageSelection: (messageId: number) => void;
  onLoadOlder: () => void;
  onAnalyzeSelected: () => void;
  onAnalyzeRange: () => void;
  onAnalyzeLast300: () => void;
}

export function ChatView({
  chat,
  messages,
  selectedMessageIds,
  hasMore,
  loading,
  rangeStart,
  rangeEnd,
  onRangeStartChange,
  onRangeEndChange,
  onToggleMessageSelection,
  onLoadOlder,
  onAnalyzeSelected,
  onAnalyzeRange,
  onAnalyzeLast300,
}: ChatViewProps): JSX.Element {
  if (!chat) {
    return (
      <section className="panel chat-view-panel empty">
        <p>Select a chat to browse messages.</p>
      </section>
    );
  }

  return (
    <section className="panel chat-view-panel">
      <div className="panel-header">
        <h3>{chat.title}</h3>
      </div>

      <div className="range-controls">
        <label>
          Start
          <input
            type="datetime-local"
            value={rangeStart}
            onChange={(event) => onRangeStartChange(event.target.value)}
          />
        </label>
        <label>
          End
          <input type="datetime-local" value={rangeEnd} onChange={(event) => onRangeEndChange(event.target.value)} />
        </label>
      </div>

      <div className="analysis-actions">
        <button type="button" onClick={onAnalyzeLast300} disabled={loading}>
          Analyze last 300
        </button>
        <button type="button" onClick={onAnalyzeRange} disabled={loading || !rangeStart || !rangeEnd}>
          Analyze range
        </button>
        <button type="button" onClick={onAnalyzeSelected} disabled={loading || selectedMessageIds.size === 0}>
          Analyze selected ({selectedMessageIds.size})
        </button>
      </div>

      {hasMore ? (
        <button type="button" className="secondary" onClick={onLoadOlder} disabled={loading}>
          Load older messages
        </button>
      ) : null}

      <ul className="messages-list">
        {messages.map((message) => (
          <li key={message.id} className={message.senderLabel === "Me" ? "message-row me" : "message-row other"}>
            <label className="message-item">
              <input
                type="checkbox"
                checked={selectedMessageIds.has(message.id)}
                onChange={() => onToggleMessageSelection(message.id)}
              />
              <div className="message-content">
                <div className="message-meta">
                  <strong>{message.senderLabel}</strong>
                  <span>{new Date(message.timestamp).toLocaleString()}</span>
                </div>
                <p>{message.text}</p>
              </div>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
