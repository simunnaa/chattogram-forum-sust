import { useEffect, useRef } from "react";

export function PageHeader({ eyebrow = "Administration", title, description, action }) {
  return <header className="mb-7 flex flex-wrap items-start justify-between gap-4"><div className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5C9A81]">{eyebrow}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-[#234F3D] sm:text-3xl">{title}</h1>{description && <p className="mt-2 text-sm leading-6 text-gray-600">{description}</p>}</div>{action}</header>;
}
export function Alert({ children, success = false }) {
  if (!children) return null;
  return <p role={success ? "status" : "alert"} className={`my-4 rounded-xl border p-4 text-sm leading-6 ${success ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}>{children}</p>;
}
export function StatusBadge({ value }) {
  const colors = { approved: "bg-green-50 text-green-800", pending: "bg-amber-50 text-amber-800", rejected: "bg-red-50 text-red-800", current: "bg-[#DCEDE4] text-[#234F3D]", active: "bg-green-50 text-green-800", inactive: "bg-gray-100 text-gray-600", published: "bg-green-50 text-green-800", draft: "bg-amber-50 text-amber-800", unread: "bg-blue-50 text-blue-800", read: "bg-gray-100 text-gray-600" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${colors[value] || "bg-gray-100 text-gray-700"}`}>{value}</span>;
}
export function LoadingRows({ label = "Loading records…" }) {
  return <div role="status" className="rounded-2xl border border-[#7FB59C]/20 bg-white p-10 text-center text-sm text-gray-600"><span aria-hidden="true" className="mb-3 inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#DCEDE4] border-t-[#2F6B52]" /><p>{label}</p></div>;
}
export function EmptyState({ title = "No records found", description = "Try a different search or add your first record." }) {
  return <div className="rounded-2xl border border-dashed border-[#7FB59C]/40 bg-white/70 px-6 py-12 text-center"><h2 className="font-semibold text-[#234F3D]">{title}</h2><p className="mt-2 text-sm leading-6 text-gray-500">{description}</p></div>;
}
export function Pagination({ meta, page, onPageChange }) {
  const totalPages = Number(meta?.totalPages || meta?.pages || 1);
  if (totalPages < 2) return meta?.total !== undefined ? <p className="mt-5 text-sm text-gray-500">{meta.total} record{meta.total === 1 ? "" : "s"}</p> : null;
  return <nav aria-label="Pagination" className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm"><p className="text-gray-500">Page {page} of {totalPages}{meta?.total !== undefined ? ` · ${meta.total} records` : ""}</p><div className="flex gap-2"><button className="rounded-lg border border-[#7FB59C]/40 bg-white px-4 py-2 disabled:opacity-40" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>Previous</button><button className="rounded-lg border border-[#7FB59C]/40 bg-white px-4 py-2 disabled:opacity-40" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>Next</button></div></nav>;
}
export function ConfirmDialog({ title, children, onConfirm, onClose, busy, error, confirmLabel = "Delete record", danger = true }) {
  const ref = useRef(null);
  useEffect(() => { const dialog = ref.current; if (!dialog.open) dialog.showModal(); }, []);
  return <dialog ref={ref} onClose={onClose} onCancel={(event) => { if (busy) event.preventDefault(); }} aria-labelledby="confirm-title" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-[#FFFFF3] p-6 shadow-xl backdrop:bg-black/45"><h2 id="confirm-title" className="text-xl font-bold text-[#234F3D]">{title}</h2><div className="mt-3 text-sm leading-6 text-gray-600">{children}</div><Alert>{error}</Alert><div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" disabled={busy} className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm disabled:opacity-50" onClick={onClose}>Cancel</button><button type="button" disabled={busy} onClick={onConfirm} className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${danger ? "bg-red-700 hover:bg-red-800" : "bg-[#2F6B52] hover:bg-[#234F3D]"}`}>{busy ? "Working…" : confirmLabel}</button></div></dialog>;
}
