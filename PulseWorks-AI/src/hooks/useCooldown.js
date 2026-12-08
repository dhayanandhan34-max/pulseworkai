import { useCallback, useEffect, useState } from "react";

// Counts down seconds after the server says "too many requests" (HTTP 429), so the person knows when to try again.
export function useCooldown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  // Call this with the error from an AI request. It starts the timer only when the error was a rate-limit one.
  const fromError = useCallback((err) => {
    if (err?.response?.status !== 429) return;
    const s = Number(err.response.data?.retryAfter) || Number(err.response.headers?.["retry-after"]) || 0;
    if (s > 0 && s <= 300) setLeft(Math.ceil(s)); // long waits (a daily limit) are shown as the message only
  }, []);
  return { left, fromError };
}
