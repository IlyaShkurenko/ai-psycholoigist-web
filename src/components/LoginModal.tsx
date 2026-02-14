import { FormEvent, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

import type { AuthState } from "../types";

interface LoginModalProps {
  open: boolean;
  authState: AuthState;
  qrLink?: string;
  statusMessage: string | null;
  loading: boolean;
  onSubmitPhone: (phone: string) => Promise<void>;
  onStartQr: () => Promise<void>;
  onSubmitCode: (code: string) => Promise<void>;
  onSubmitPassword: (password: string) => Promise<void>;
}

export function LoginModal({
  open,
  authState,
  qrLink,
  statusMessage,
  loading,
  onSubmitPhone,
  onStartQr,
  onSubmitCode,
  onSubmitPassword,
}: LoginModalProps): JSX.Element | null {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [authMethod, setAuthMethod] = useState<"phone" | "qr">("phone");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (authState === "wait_other_device_confirmation") {
      setAuthMethod("qr");
    }
  }, [authState]);

  useEffect(() => {
    if (authMethod !== "qr") {
      setQrDataUrl(null);
      return;
    }

    if (!qrLink) {
      setQrDataUrl(null);
      return;
    }

    let cancelled = false;
    void QRCode.toDataURL(qrLink, {
      margin: 1,
      width: 220,
    }).then((dataUrl) => {
      if (!cancelled) {
        setQrDataUrl(dataUrl);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authMethod, qrLink]);

  const stepLabel = useMemo(() => {
    switch (authState) {
      case "wait_phone_number":
        return authMethod === "phone" ? "Step 1/3: Enter phone" : "Step 1/3: Generate QR";
      case "wait_other_device_confirmation":
        return "Step 1/3: Scan QR in Telegram app";
      case "wait_code":
        return "Step 2/3: Enter code";
      case "wait_password":
        return "Step 3/3: Enter 2FA password";
      case "ready":
        return "Connected";
      default:
        return "Authentication";
    }
  }, [authMethod, authState]);

  if (!open) {
    return null;
  }

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (authState === "wait_phone_number" && authMethod === "phone") {
      await onSubmitPhone(phone);
      return;
    }

    if (authState === "wait_code") {
      await onSubmitCode(code);
      return;
    }

    if (authState === "wait_password") {
      await onSubmitPassword(password);
    }
  }

  const canSwitchMethod = authState === "wait_phone_number";

  const showSubmitButton =
    !(authMethod === "qr" && (authState === "wait_phone_number" || authState === "wait_other_device_confirmation"));

  const submitLabel = "Continue";

  const handleSelectPhone = (): void => {
    setAuthMethod("phone");
  };

  const handleSelectQr = (): void => {
    setAuthMethod("qr");
    if (authState === "wait_phone_number" || authState === "wait_other_device_confirmation") {
      void onStartQr();
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <h2>Connect Telegram</h2>
        <p className="muted">{stepLabel}</p>

        {canSwitchMethod ? (
          <div className="auth-mode-switch">
            <button
              type="button"
              className={authMethod === "phone" ? "secondary auth-mode active" : "secondary auth-mode"}
              onClick={handleSelectPhone}
            >
              By phone
            </button>
            <button
              type="button"
              className={authMethod === "qr" ? "secondary auth-mode active" : "secondary auth-mode"}
              onClick={handleSelectQr}
            >
              By QR code
            </button>
          </div>
        ) : null}

        <form onSubmit={handleSubmit}>
          {authMethod === "phone" && authState === "wait_phone_number" ? (
            <label>
              Phone number
              <input
                type="tel"
                placeholder="+1234567890"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
            </label>
          ) : null}

          {authMethod === "qr" && (authState === "wait_phone_number" || authState === "wait_other_device_confirmation") ? (
            <div className="qr-auth-box">
              <p className="muted">Open Telegram app, then Settings, Devices, Link Desktop Device.</p>
              {loading ? <p className="muted">Generating QR...</p> : null}
              {qrDataUrl ? <img src={qrDataUrl} alt="Telegram login QR" className="qr-image" /> : null}
            </div>
          ) : null}

          {authState === "wait_code" && (
            <label>
              Code
              <input
                type="text"
                placeholder="12345"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
              />
            </label>
          )}

          {authState === "wait_password" && (
            <label>
              2FA password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
          )}

          {showSubmitButton ? (
            <button type="submit" disabled={loading || authState === "ready"}>
              {loading ? "Submitting..." : submitLabel}
            </button>
          ) : null}
        </form>

        {statusMessage && <p className="status-line">{statusMessage}</p>}
      </div>
    </div>
  );
}
