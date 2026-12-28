import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../services/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const result = await api("/auth/me");
      setAdmin(result.data.admin);
      setError("");
      return result.data.admin;
    } catch (failure) {
      setAdmin(null);
      if (failure.status !== 401) setError(failure.message);
      return null;
    } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    api("/auth/me").then((result) => { if (active) setAdmin(result.data.admin); })
      .catch((failure) => { if (active && failure.status !== 401) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    const expired = () => { setAdmin(null); setLoading(false); };
    window.addEventListener("csf:unauthorized", expired);
    return () => { active = false; window.removeEventListener("csf:unauthorized", expired); };
  }, []);
  const login = useCallback(async (username, password) => {
    const result = await api("/auth/login", { method: "POST", body: { username, password } });
    setAdmin(result.data.admin);
    setError("");
    return result.data.admin;
  }, []);
  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST", body: {} });
    setAdmin(null);
  }, []);
  const clearSession = useCallback(() => setAdmin(null), []);
  const value = useMemo(() => ({ admin, loading, error, login, logout, refresh, clearSession }),
    [admin, loading, error, login, logout, refresh, clearSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
