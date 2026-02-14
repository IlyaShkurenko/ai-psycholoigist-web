import { useEffect } from "react";

import { openSessionSocket } from "../api";
import type { TdlibEvent } from "../types";

export function useSessionSocket(
  sessionId: string | null,
  onEvent: (event: TdlibEvent) => void,
  onError: (message: string) => void,
): void {
  useEffect(() => {
    if (!sessionId) {
      return;
    }

    const socket = openSessionSocket(sessionId);

    socket.onmessage = (message) => {
      try {
        const parsed = JSON.parse(message.data) as TdlibEvent;
        onEvent(parsed);
      } catch {
        onError("Failed to parse realtime event");
      }
    };

    socket.onerror = () => {
      onError("Realtime connection error");
    };

    return () => {
      socket.close();
    };
  }, [sessionId, onEvent, onError]);
}
