import { useCallback, useEffect, useState } from "react";
import { api } from "../services/apiClient";

const EMPTY = [];

export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function usePublicList(resource, filters = {}, limit = 24) {
  const filterKey = JSON.stringify(Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== "" && value !== "All" && value !== "all")));
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const [revision, setRevision] = useState(0);
  const requestKey = `${resource}:${filterKey}:${page}:${limit}:${revision}`;
  const [state, setState] = useState({ key: "", data: EMPTY, meta: {}, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    api(resource, { params: { ...JSON.parse(filterKey), page, limit }, signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setState({ key: requestKey, data: Array.isArray(result.data) ? result.data : [], meta: result.meta || {}, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ key: requestKey, data: EMPTY, meta: {}, error: error.message || "We could not load this information. Please try again." });
      });
    return () => controller.abort();
  }, [resource, filterKey, page, limit, requestKey]);
  const current = state.key === requestKey;
  const setPage = useCallback((next) => setPaging({ key: filterKey, page: Math.max(1, next) }), [filterKey]);
  const retry = useCallback(() => setRevision((value) => value + 1), []);
  return { data: current ? state.data : EMPTY, meta: state.meta, loading: !current, error: current ? state.error : "", page, setPage, retry };
}

export function usePublicRecord(resource) {
  const [revision, setRevision] = useState(0);
  const key = `${resource}:${revision}`;
  const [state, setState] = useState({ key: "", data: null, error: "" });
  useEffect(() => {
    if (!resource) return;
    const controller = new AbortController();
    api(resource, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setState({ key, data: result.data, error: "" }); })
      .catch((error) => { if (!controller.signal.aborted) setState({ key, data: null, error: error.message || "We could not load this information." }); });
    return () => controller.abort();
  }, [resource, key]);
  const retry = useCallback(() => setRevision((value) => value + 1), []);
  return { data: state.key === key ? state.data : null, loading: !!resource && state.key !== key, error: state.key === key ? state.error : "", retry };
}
