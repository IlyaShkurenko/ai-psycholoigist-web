import { useMemo, useState } from "react";

import type { ChatSummary } from "../types";

interface ChatListProps {
  chats: ChatSummary[];
  selectedChatId: number | null;
  onSelectChat: (chatId: number) => void;
  onAnalyzeLast300: (chatId: number) => void;
  disabled?: boolean;
  loading?: boolean;
}

export function ChatList({
  chats,
  selectedChatId,
  onSelectChat,
  onAnalyzeLast300,
  disabled,
  loading,
}: ChatListProps): JSX.Element {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (!normalized) {
      return chats;
    }
    return chats.filter((chat) => chat.title.toLowerCase().includes(normalized));
  }, [chats, search]);

  return (
    <section className="panel chat-list-panel">
      <div className="panel-header">
        <h3>Chats</h3>
      </div>

      <input
        className="search-input"
        placeholder="Search chats"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <ul className="chat-list">
        {filtered.map((chat) => (
          <li key={chat.id} className={chat.id === selectedChatId ? "chat-item selected" : "chat-item"}>
            <button type="button" className="chat-main-button" onClick={() => onSelectChat(chat.id)}>
              <span className="chat-title">{chat.title}</span>
              <span className="chat-snippet">{chat.lastMessageSnippet ?? "No messages"}</span>
            </button>

            <div className="chat-actions">
              {chat.unreadCount ? <span className="badge">{chat.unreadCount}</span> : null}
              <button
                type="button"
                className="small-button"
                onClick={() => onAnalyzeLast300(chat.id)}
                disabled={disabled}
              >
                Analyze last 300
              </button>
            </div>
          </li>
        ))}
      </ul>

      {loading && filtered.length === 0 ? <p className="muted">Loading chats...</p> : null}
      {!loading && filtered.length === 0 ? <p className="muted">No private chats found.</p> : null}
    </section>
  );
}
