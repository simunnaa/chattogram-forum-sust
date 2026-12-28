import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Alert } from "../../components/admin/AdminUI";

export default function Login() {
  const { admin, loading, login, error: sessionError } = useAuth();
  const location = useLocation();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const destination = typeof location.state?.from === "string" && location.state.from.startsWith("/admin") && !location.state.from.startsWith("/admin/login") ? location.state.from : "/admin";
  // Give auth state sole ownership of this redirect, avoiding competing
  // navigations while a lazy admin route is still loading.
  if (!loading && admin) return <Navigate to={destination} replace />;
  const submit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try { await login(String(data.get("username")).trim(), String(data.get("password"))); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <main className="flex min-h-screen items-center justify-center bg-[#FFFFF3] px-4 py-12">
    <section className="w-full max-w-md rounded-3xl border border-[#7FB59C]/25 bg-white p-7 shadow-sm sm:p-9">
      <Link to="/" className="text-sm font-medium text-[#2F6B52]">← Back to the website</Link>
      <div className="mt-8"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5C9A81]">Chattogram Forum, SUST</p><h1 className="mt-3 text-3xl font-bold tracking-tight text-[#234F3D]">Welcome back.</h1><p className="mt-3 text-sm leading-6 text-gray-500">Sign in to manage the Forum's members, stories and community.</p></div>
      <Alert success>{location.state?.message}</Alert>
      <Alert>{error || sessionError}</Alert>
      <form onSubmit={submit} className="mt-7 space-y-5">
        <div><label htmlFor="admin-username" className="block text-sm font-medium text-gray-700">Username</label><input id="admin-username" name="username" autoComplete="username" required maxLength={100} disabled={busy} className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-[#2F6B52] focus:ring-2 focus:ring-[#7FB59C]/20" /></div>
        <div><label htmlFor="admin-password" className="block text-sm font-medium text-gray-700">Password</label><div className="relative mt-2"><input id="admin-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={128} disabled={busy} className="w-full rounded-xl border border-gray-300 py-3 pl-4 pr-16 outline-none focus:border-[#2F6B52] focus:ring-2 focus:ring-[#7FB59C]/20" /><button type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? "Hide password" : "Show password"} className="absolute inset-y-0 right-3 text-xs font-semibold text-[#2F6B52]">{visible ? "Hide" : "Show"}</button></div></div>
        <button type="submit" disabled={busy || loading} className="w-full rounded-xl bg-[#2F6B52] py-3 font-semibold text-white hover:bg-[#234F3D] disabled:opacity-50">{busy ? "Signing in…" : loading ? "Checking session…" : "Sign in"}</button>
      </form>
      <p className="mt-6 text-xs leading-5 text-gray-500">For authorized administrators. Students and alumni can apply from the public website without an account.</p>
    </section>
  </main>;
}
