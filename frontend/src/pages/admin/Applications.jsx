import { useEffect, useRef, useState } from "react";
import { api } from "../../services/apiClient";
import useAdminQuery from "../../components/admin/useAdminQuery";
import { Alert, ConfirmDialog, EmptyState, LoadingRows, PageHeader, Pagination, StatusBadge } from "../../components/admin/AdminUI";

const detailFields = [["name", "Name"], ["gender", "Gender"], ["department", "Department"], ["session", "Academic session"], ["college", "College"], ["upazila", "Upazila"], ["profession", "Profession"], ["organization", "Organization"], ["country", "Country"], ["city", "City"], ["email", "Email address"], ["phone", "Phone number"], ["facebook", "Facebook"], ["linkedin", "LinkedIn"], ["bio", "Biography"], ["message", "Application message"]];
const dateText = (date) => date ? new Date(date).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) : "—";

function ReviewDialog({ application, status, endpoint, onClose, onSaved }) {
  const ref = useRef(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`${endpoint}/${application._id || application.id}/review`, { method: "PATCH", body: { status, reviewNote: note.trim() } });
      onSaved(`${application.name}'s application was ${status}.`);
      onClose();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <dialog ref={ref} onClose={onClose} onCancel={(event) => { if (busy) event.preventDefault(); }} aria-labelledby="review-title" className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-[#FFFFF3] p-6 shadow-2xl backdrop:bg-black/45">
    <h2 id="review-title" className="text-xl font-bold text-[#234F3D]">{status === "approved" ? "Approve" : "Reject"} application?</h2><p className="mt-3 text-sm leading-6 text-gray-600"><strong>{application.name}</strong>{status === "approved" ? " will appear in the public directory. Their email and phone are published only if they gave consent." : " will remain private. Your review is recorded for the admin team."}</p>
    <form onSubmit={submit} className="mt-5"><label htmlFor="review-note" className="block text-sm font-medium text-gray-700">Internal review note (optional)</label><textarea id="review-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} rows={4} disabled={busy} className="mt-2 w-full rounded-xl border border-gray-300 bg-white p-3 text-sm outline-none focus:border-[#2F6B52]" /><Alert>{error}</Alert><div className="mt-5 flex flex-wrap justify-end gap-3"><button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm disabled:opacity-50">Cancel</button><button type="submit" disabled={busy} className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${status === "approved" ? "bg-[#2F6B52]" : "bg-red-700"}`}>{busy ? "Saving review…" : status === "approved" ? "Approve application" : "Reject application"}</button></div></form>
  </dialog>;
}

export default function Applications({ kind = "members" }) {
  return <ApplicationQueue key={kind} kind={kind} />;
}

function ApplicationQueue({ kind }) {
  const alumni = kind === "alumni";
  const endpoint = alumni ? "/admin/alumni" : "/admin/member-applications";
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [review, setReview] = useState(null);
  const [message, setMessage] = useState("");
  const [remove, setRemove] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const listing = useAdminQuery(endpoint, { page, limit: 12, search, ...(status ? { status } : {}) });
  useEffect(() => { const timer = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [query]);
  const applications = Array.isArray(listing.data) ? listing.data : [];
  const deleteApplication = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await api(`${endpoint}/${remove._id || remove.id}`, { method: "DELETE" });
      setMessage(`${remove.name}'s application record was deleted.`);
      setRemove(null);
      if (applications.length === 1 && page > 1) setPage(page - 1);
      else listing.refresh();
    } catch (failure) { setDeleteError(failure.message); }
    finally { setDeleting(false); }
  };
  return <>
    <PageHeader title={alumni ? "Alumni applications" : "Membership applications"} description="Read the submitted information before making a decision. Pending and rejected applications remain private." />
    <div className="mb-5 grid gap-4 rounded-2xl border border-[#7FB59C]/20 bg-white p-4 sm:grid-cols-[1fr_190px_auto]">
      <label className="text-xs font-semibold text-gray-600">Search applications<input type="search" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={alumni ? "Search by name or department…" : "Search by name or email…"} className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2F6B52]" /></label>
      <label className="text-xs font-semibold text-gray-600">Review status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1.5 block w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="">All statuses</option></select></label>
      <button type="button" onClick={listing.refresh} disabled={listing.loading} className="self-end rounded-xl border border-[#7FB59C]/40 px-4 py-2.5 text-sm font-semibold text-[#2F6B52] disabled:opacity-50">Refresh</button>
    </div>
    <Alert success>{message}</Alert><Alert>{listing.error}</Alert>
    {listing.loading ? <LoadingRows label="Loading applications…" /> : !listing.error && applications.length === 0 ? <EmptyState title="No applications in this view" description="New applications will appear here after someone submits the public form." /> : !listing.error && <div className="space-y-4">{applications.map((application) => <article key={application._id || application.id} className="rounded-2xl border border-[#7FB59C]/20 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex min-w-0 items-center gap-4">{application.image && <img src={application.image} alt="" onError={(event) => { event.currentTarget.hidden = true; }} className="h-14 w-14 shrink-0 rounded-xl object-cover" />}<div className="min-w-0"><h2 className="break-words text-lg font-bold text-[#234F3D]">{application.name}</h2><p className="mt-1 text-sm text-gray-500">{application.department} · Session {application.session}</p></div></div><StatusBadge value={application.status} /></div>
      <details className="mt-4 rounded-xl border border-gray-200 p-3"><summary className="cursor-pointer text-sm font-semibold text-[#2F6B52]">View application details</summary><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-3">{detailFields.filter(([key]) => application[key]).map(([key, label]) => <div key={key} className={key === "bio" ? "sm:col-span-2" : "min-w-0"}><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-gray-800">{application[key]}</dd></div>)}<div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Public email consent</dt><dd className="mt-1">{application.showEmail ? "Yes" : "No — keep private"}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Public phone consent</dt><dd className="mt-1">{application.showPhone ? "Yes" : "No — keep private"}</dd></div>{application.reviewNote && <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Internal review note</dt><dd className="mt-1 whitespace-pre-wrap break-words">{application.reviewNote}</dd></div>}</dl></details>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4"><p className="text-xs leading-6 text-gray-500">Submitted {dateText(application.submittedAt || application.createdAt)} (Bangladesh time){application.reviewedAt && <><br />Reviewed {dateText(application.reviewedAt)}</>}</p><div className="flex flex-wrap gap-2">{(!alumni || application.status !== "approved") && <button type="button" onClick={() => { setDeleteError(""); setRemove(application); }} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">Delete application</button>}{application.status === "pending" && <><button type="button" onClick={() => setReview({ application, status: "rejected" })} className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100">Reject</button><button type="button" onClick={() => setReview({ application, status: "approved" })} className="rounded-xl bg-[#2F6B52] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#234F3D]">Approve</button></>}</div></div>
    </article>)}</div>}
    {!listing.loading && !listing.error && <Pagination meta={listing.meta} page={page} onPageChange={setPage} />}
    {remove && <ConfirmDialog title="Delete application record?" confirmLabel="Delete application" busy={deleting} error={deleteError} onConfirm={deleteApplication} onClose={() => { if (!deleting) setRemove(null); }}><p>This permanently deletes the application record and its submitted details for <strong>{remove.name}</strong>.</p>{!alumni && remove.status === "approved" && <p className="mt-2">The approved member profile remains in the Members directory. Manage that separate profile in Members if it also needs removal.</p>}<p className="mt-2">This cannot be undone.</p></ConfirmDialog>}
    {review && <ReviewDialog {...review} endpoint={endpoint} onClose={() => setReview(null)} onSaved={(value) => { setMessage(value); listing.refresh(); }} />}
  </>;
}
