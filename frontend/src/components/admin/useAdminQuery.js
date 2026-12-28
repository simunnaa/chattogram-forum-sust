import { useCallback, useEffect, useState } from "react";
import { api } from "../../services/apiClient";

export default function useAdminQuery(path, params = {}) {
  const queryKey = JSON.stringify(params);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setState((previous) => ({ ...previous, loading: true, error: "" }));
      try {
        const response = await api(path, { params: JSON.parse(queryKey), signal: controller.signal });
        if (!controller.signal.aborted) setState({ data: response.data, meta: response.meta, loading: false, error: "" });
      } catch (failure) {
        if (!controller.signal.aborted) setState((previous) => ({ ...previous, loading: false, error: failure.message }));
      }
    });
    return () => controller.abort();
  }, [path, queryKey, revision]);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  return { ...state, refresh };
}
