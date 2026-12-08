import { useEffect, useState } from "react";
import { pingApi } from "@/services/mockService";

// Asks our backend if it is alive (right now, then every 30 seconds).
// Returns [status, setStatus]. setStatus lets the dashboard preview other banner states.
export function useSystemStatus() {
  const [status, setStatus] = useState("checking");
  useEffect(() => {
    let stop = false;
    const check = () => pingApi().then(() => !stop && setStatus("operational")).catch(() => !stop && setStatus("outage"));
    check();
    const t = setInterval(check, 30000);
    return () => { stop = true; clearInterval(t); };
  }, []);
  return [status, setStatus];
}
