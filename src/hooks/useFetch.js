import { useCallback, useEffect, useState } from "react";

// Handles loading + error state for any axios call. Pass a stable function.
export function useFetch(fn) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fn()
      .then(setData)
      .catch((e) => setError(e.friendlyMessage || e.message))
      .finally(() => setLoading(false));
  }, [fn]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load };
}
