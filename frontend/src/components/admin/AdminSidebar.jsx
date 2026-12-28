import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

const links = [
  ["/admin", "Overview", "◈"],
  ["/admin/member-applications", "Member applications", "↗"],
  ["/admin/members", "Members", "♧"],
  ["/admin/advisors", "Advisors", "◇"],
  ["/admin/committees", "Committees", "◎"],
  ["/admin/events-notices", "Events, notices & activities", "▤"],
  ["/admin/alumni-applications", "Alumni applications", "↗"],
  ["/admin/alumni", "Alumni directory", "♧"],
  ["/admin/gallery", "Gallery", "▧"],
  ["/admin/sponsors", "Sponsors", "✧"],
  ["/admin/hero-slides", "Hero slideshow", "▣"],
  ["/admin/contact", "Contact inbox", "✉"],
  ["/admin/profile", "My account", "⚙"],
];

export default function AdminSidebar({ onLogout, loggingOut, admin }) {
  const [open, setOpen] = useState(false);
  return <aside className="shrink-0 bg-[#234F3D] text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:overflow-y-auto">
    <div className="flex items-center justify-between px-5 py-6">
      <Link to="/admin" className="min-w-0"><span className="block text-xs font-medium uppercase tracking-[0.18em] text-[#B8DAC8]">Administration</span><span className="mt-1 block text-lg font-bold leading-tight">Chattogram Forum<br />SUST</span></Link>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="admin-navigation" className="rounded-lg border border-white/25 px-3 py-2 text-sm lg:hidden">{open ? "Close" : "Menu"}</button>
    </div>
    <div id="admin-navigation" className={`${open ? "block" : "hidden"} px-3 pb-5 lg:block`}>
      <nav aria-label="Admin navigation" className="space-y-1">
        {links.map(([to, label, icon]) => <NavLink key={to} to={to} end={to === "/admin"} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm leading-5 transition ${isActive ? "bg-[#DCEDE4] font-semibold text-[#234F3D]" : "text-white/85 hover:bg-white/10"}`}><span aria-hidden="true" className="w-5 text-center text-base">{icon}</span>{label}</NavLink>)}
      </nav>
      <div className="mt-6 border-t border-white/20 px-3 pt-5">
        <p className="break-words text-sm font-semibold">{admin?.name || admin?.username || "Administrator"}</p>
        <p className="mt-1 text-xs text-white/65">{admin?.role || "admin"}</p>
        <Link to="/" className="mt-4 block rounded-lg border border-white/25 px-3 py-2 text-center text-sm hover:bg-white/10">View public website ↗</Link>
        <button type="button" onClick={onLogout} disabled={loggingOut} className="mt-2 w-full rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-50">{loggingOut ? "Signing out…" : "Sign out"}</button>
      </div>
    </div>
  </aside>;
}
