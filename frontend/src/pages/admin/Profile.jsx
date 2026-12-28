import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/apiClient";
import { useAuth } from "../../context/AuthContext";
import { Alert, PageHeader } from "../../components/admin/AdminUI";

const inputClass = "mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#2F6B52] focus:ring-2 focus:ring-[#7FB59C]/20";

export default function Profile() {
  const { admin, refresh, clearSession } = useAuth();
  const navigate = useNavigate();
  const [profileBusy, setProfileBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [message, setMessage] = useState("");
  const updateProfile = async (event) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setProfileBusy(true);
    setProfileError("");
    setMessage("");
    try { await api("/auth/profile", { method: "PATCH", body: { name: String(values.get("name")).trim() } }); await refresh(); setMessage("Your display name was updated."); }
    catch (failure) { setProfileError(failure.message); }
    finally { setProfileBusy(false); }
  };
  const changePassword = async (event) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const newPassword = String(values.get("newPassword"));
    if (newPassword !== values.get("confirmPassword")) { setPasswordError("The new passwords do not match."); return; }
    if (new TextEncoder().encode(newPassword).length > 72) { setPasswordError("Use a password no longer than 72 bytes."); return; }
    setPasswordBusy(true);
    setPasswordError("");
    try {
      await api("/auth/password", { method: "PATCH", body: { currentPassword: String(values.get("currentPassword")), newPassword } });
      clearSession();
      navigate("/admin/login", { replace: true, state: { message: "Your password was changed and all admin sessions were signed out. Sign in with your new password." } });
    } catch (failure) { setPasswordError(failure.message); }
    finally { setPasswordBusy(false); }
  };
  return <>
    <PageHeader title="My account" description="Update your display name and keep your administrator account secure." />
    <div className="grid items-start gap-6 xl:grid-cols-2"><section className="rounded-2xl border border-[#7FB59C]/20 bg-white p-5 sm:p-7"><h2 className="text-lg font-bold text-[#234F3D]">Account profile</h2><dl className="mt-5 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-xs uppercase tracking-wide text-gray-500">Username</dt><dd className="mt-1 break-words font-semibold">{admin.username}</dd></div><div><dt className="text-xs uppercase tracking-wide text-gray-500">Role</dt><dd className="mt-1 font-semibold capitalize">{admin.role}</dd></div></dl><Alert success>{message}</Alert><Alert>{profileError}</Alert><form onSubmit={updateProfile} className="mt-6"><label htmlFor="profile-name" className="text-sm font-medium text-gray-700">Display name</label><input id="profile-name" name="name" defaultValue={admin.name || admin.username} required maxLength={120} autoComplete="name" disabled={profileBusy} className={inputClass} /><button type="submit" disabled={profileBusy} className="mt-5 rounded-xl bg-[#2F6B52] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{profileBusy ? "Saving…" : "Save profile"}</button></form></section>
    <section className="rounded-2xl border border-[#7FB59C]/20 bg-white p-5 sm:p-7"><h2 className="text-lg font-bold text-[#234F3D]">Change password</h2><p className="mt-2 text-sm leading-6 text-gray-500">Use at least 12 characters with uppercase and lowercase letters and a number. Changing your password signs out all sessions.</p><Alert>{passwordError}</Alert><form onSubmit={changePassword} className="mt-5 space-y-4"><fieldset disabled={passwordBusy} className="space-y-4"><div><label htmlFor="current-password" className="text-sm font-medium text-gray-700">Current password</label><input id="current-password" name="currentPassword" type="password" required maxLength={128} autoComplete="current-password" className={inputClass} /></div><div><label htmlFor="new-password" className="text-sm font-medium text-gray-700">New password</label><input id="new-password" name="newPassword" type="password" required minLength={12} maxLength={72} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{12,72}" title="Use 12 or more characters with uppercase, lowercase and a number." autoComplete="new-password" className={inputClass} /></div><div><label htmlFor="confirm-password" className="text-sm font-medium text-gray-700">Confirm new password</label><input id="confirm-password" name="confirmPassword" type="password" required minLength={12} maxLength={72} autoComplete="new-password" className={inputClass} /></div></fieldset><button type="submit" disabled={passwordBusy} className="rounded-xl bg-[#2F6B52] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{passwordBusy ? "Changing password…" : "Change password"}</button></form></section></div>
  </>;
}
