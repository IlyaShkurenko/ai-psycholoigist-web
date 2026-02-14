import { useState } from "react";

interface ConsentModalProps {
  open: boolean;
  onAccept: (allowStorage: boolean) => void;
  onCancel: () => void;
}

export function ConsentModal({ open, onAccept, onCancel }: ConsentModalProps): JSX.Element | null {
  const [allowStorage, setAllowStorage] = useState(false);

  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <h2>Consent</h2>
        <p>We will send only selected messages to an AI provider for analysis.</p>

        <label className="checkbox-line">
          <input
            type="checkbox"
            checked={allowStorage}
            onChange={(event) => setAllowStorage(event.target.checked)}
          />
          Allow storing selected messages (without contacts) for personalization.
        </label>

        <p className="muted">MVP default: disabled/no persistent message storage.</p>

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" onClick={() => onAccept(allowStorage)}>
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
