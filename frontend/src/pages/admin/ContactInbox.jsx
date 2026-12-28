import { useEffect, useState } from "react";
import { api } from "../../services/apiClient";
import useAdminQuery from "../../components/admin/useAdminQuery";
import { Alert, ConfirmDialog, EmptyState, LoadingRows, PageHeader, Pagination, StatusBadge } from "../../components/admin/AdminUI";

export default function ContactInbox() {
  const [readFilter, setReadFilter] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [remove, setRemove] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const listing = useAdminQuery("/admin/contact", { page, limit: 15, search, ...(readFilter ? { isRead: readFilter } : {}) });
  useEffect(() => { const timer = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [query]);
  const records = Array.isArray(listing.data) ? listing.data : [];
  const changeRead = async (record) => {
    setBusyId(record._id || record.id);
    setError("");
    setMessage("");
    try {
      await api(`/admin/contact/${record._id || record.id}/read`, { method: "PATCH", body: { isRead: !record.isRead } });
      setMessage(`Message marked as ${record.isRead ? "unread" : "read"}.`);
      listing.refresh();
    } catch (failure) { setError(failure.message); }
    finally { setBusyId(null); }
  };
  const deleteMessage = async () => {
    const id = remove._id || remove.id;
    setBusyId(id);
    setDeleteError("");
    try {
      await api(`/admin/contact/${id}`, { method: "DELETE" });
      setMessage("The contact message was deleted.");
      setRemove(null);
      if (records.length === 1 && page > 1) setPage(page - 1);
      else listing.refresh();
    } catch (failure) { setDeleteError(failure.message); }
    finally { setBusyId(null); }
  };
  return <>
    <PageHeader title="Contact inbox" description="Messages submitted through the public Contact form. Only signed-in administrators can access this inbox." />
    <div className="mb-5 grid gap-4 rounded-2xl border border-[#7FB59C]/20 bg-white p-4 sm:grid-cols-[1fr_170px_auto]"><label className="text-xs font-semibold text-gray-600">Search messages<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} placeholder="Name, email, subject or message…" className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2F6B52]" /></label><label className="text-xs font-semibold text-gray-600">Read status<select value={readFilter} onChange={(event) => { setReadFilter(event.target.value); setPage(1); }} className="mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal"><option value="">All messages</option><option value="false">Unread</option><option value="true">Read</option></select></label><button type="button" onClick={listing.refresh} disabled={listing.loading} className="self-end rounded-xl border border-[#7FB59C]/40 px-4 py-2.5 text-sm font-semibold text-[#2F6B52] disabled:opacity-50">Refresh</button></div>
    <Alert success>{message}</Alert><Alert>{error || listing.error}</Alert>
    {listing.loading ? <LoadingRows label="Loading messages…" /> : !listing.error && records.length === 0 ? <EmptyState title="No messages in this view" description="New messages will appear here after a visitor submits the Contact form." /> : !listing.error && <div className="space-y-4">{records.map((record) => <article key={record._id || record.id} className={`rounded-2xl border bg-white p-5 ${record.isRead ? "border-gray-200" : "border-[#7FB59C]/65"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words text-lg font-bold text-[#234F3D]">{record.subject}</h2><p className="mt-2 break-words text-sm text-gray-600">{record.name} · <a href={`mailto:${record.email}`} className="underline underline-offset-2">{record.email}</a></p>{record.phone && <p className="mt-1 text-sm text-gray-500">{record.phone}</p>}</div><StatusBadge value={record.isRead ? "read" : "unread"} /></div><p className="mt-5 whitespace-pre-wrap break-words rounded-xl bg-[#FFFFF3] p-4 text-sm leading-7 text-gray-700">{record.message}</p><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-gray-500">{new Date(record.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })} (Bangladesh time)</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => changeRead(record)} disabled={busyId !== null} className="rounded-xl border border-[#7FB59C]/40 px-4 py-2 text-sm font-semibold text-[#2F6B52] hover:bg-[#DCEDE4] disabled:opacity-50">{busyId === (record._id || record.id) ? "Updating…" : `Mark as ${record.isRead ? "unread" : "read"}`}</button><button type="button" onClick={() => { setDeleteError(""); setRemove(record); }} disabled={busyId !== null} className="rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50">Delete message</button></div></div></article>)}</div>}
    {!listing.loading && !listing.error && <Pagination meta={listing.meta} page={page} onPageChange={setPage} />}
    {remove && <ConfirmDialog title="Delete contact message?" confirmLabel="Delete message" busy={busyId !== null} error={deleteError} onConfirm={deleteMessage} onClose={() => { if (!busyId) setRemove(null); }}><p>This permanently deletes the message <strong>{remove.subject}</strong> from {remove.name}, including the contact details submitted with it.</p><p className="mt-2">This cannot be undone.</p></ConfirmDialog>}
  </>;
}
