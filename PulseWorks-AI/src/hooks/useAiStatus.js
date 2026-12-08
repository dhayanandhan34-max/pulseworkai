import { useEffect, useState } from "react";
import { getAiStatus } from "@/services/aiService";

// Is the AI switched on in the backend (is the Gemini key set)? Asked once per page.
export function useAiStatus() {
  const [status, setStatus] = useState({ loading: true, enabled: false, limits: null });
  useEffect(() => {
    let stop = false;
    getAiStatus()
      .then((s) => !stop && setStatus({ loading: false, ...s }))
      .catch(() => !stop && setStatus({ loading: false, enabled: false, limits: null }));
    return () => { stop = true; };
  }, []);
  return status;
}
