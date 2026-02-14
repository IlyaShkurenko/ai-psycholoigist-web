import { DateRangePicker } from "./DateRangePicker";
import type { ChatMessage, ChatSummary } from "../types";

interface DateRangeValue {
  from?: Date;
  to?: Date;
}

interface ChatViewProps {
  chat: ChatSummary | null;
  messages: ChatMessage[];
  selectedMessageIds: Set<number>;
  hasMore: boolean;
  loadingMessages: boolean;
  actionBusy: boolean;
  range: DateRangeValue;
  onRangeChange: (value: DateRangeValue) => void;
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
  loadingMessages,
  actionBusy,
  range,
  onRangeChange,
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

  const hasRange = Boolean(range.from && range.to);

  return (
    <section className="panel chat-view-panel">
      <div className="panel-header">
        <h3>{chat.title}</h3>
      </div>

      <div className="range-controls">
        <label>
          Date range
          <DateRangePicker value={range} onChange={onRangeChange} />
        </label>
      </div>

      <div className="analysis-actions">
        <button type="button" onClick={onAnalyzeLast300} disabled={actionBusy || loadingMessages}>
          Analyze last 300
        </button>
        <button type="button" onClick={onAnalyzeRange} disabled={actionBusy || loadingMessages || !hasRange}>
          Analyze range
        </button>
        <button
          type="button"
          onClick={onAnalyzeSelected}
          disabled={actionBusy || loadingMessages || selectedMessageIds.size === 0}
        >
          Analyze selected ({selectedMessageIds.size})
        </button>
      </div>

      {hasMore ? (
        <button type="button" className="secondary" onClick={onLoadOlder} disabled={actionBusy || loadingMessages}>
          Load older messages
        </button>
      ) : null}

      <div className="messages-scroll">
        {loadingMessages ? <p className="muted">Loading messages...</p> : null}
        <ul className="messages-list">
          {messages.map((message, index) => (
            <li
              key={`${message.id}-${message.timestamp}-${index}`}
              className={message.senderLabel === "Me" ? "message-row me" : "message-row other"}
            >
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

        {!loadingMessages && messages.length === 0 ? <p className="muted">No messages found for this chat.</p> : null}
      </div>
    </section>
  );
}
