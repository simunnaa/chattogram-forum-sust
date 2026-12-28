import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/apiClient";
import { resources } from "../../components/admin/adminResources";
import useAdminQuery from "../../components/admin/useAdminQuery";
import RecordForm from "../../components/admin/RecordForm";
import { Alert, ConfirmDialog, EmptyState, LoadingRows, PageHeader, Pagination, StatusBadge } from "../../components/admin/AdminUI";

const idOf = (record) => record._id || record.id;
const titleOf = (record) => record.companyName || record.title || record.name || "Untitled record";
function displayCell(record, key) {
  if (key === "members") return record.members?.length ?? 0;
  if (key === "date") return record.date ? new Date(record.date).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" }) : "—";
  if (key === "committeeName") return record.committeeName || record.committee?.name || record.committeeId?.name || "—";
  return record[key] ?? "—";
}
function recordStatus(record, resource) {
  if (resource === "committees" && (record.isCurrent || record.current)) return "current";
  if (resource === "events-notices") return record.published ? "published" : "draft";
  if (resource === "alumni") return record.active === false ? "inactive" : record.status || "approved";
  return record.active === false ? "inactive" : "active";
}

export default function ResourcePage({ resource }) {
  const config = resources[resource];
  if (!config) return <Alert>This management page could not be found.</Alert>;
  return <ResourceWorkspace key={resource} resource={resource} config={config} />;
}

function ResourceWorkspace({ resource, config }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const listing = useAdminQuery(`/admin/${resource}`, { page, limit: 20, search, ...(resource === "alumni" ? { status: "approved" } : {}) });
  const records = Array.isArray(listing.data) ? listing.data : [];
  useEffect(() => { const timer = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [query]);
  const save = async (body) => {
    const record = form?.record;
    const endpoint = `/admin/${resource}${record ? `/${idOf(record)}` : ""}`;
    const response = await api(endpoint, { method: record ? "PATCH" : "POST", body: { ...body, ...(resource === "committees" && record?.version !== undefined ? { expectedVersion: record.version } : {}) } });
    setMessage(`${titleOf(response.data)} was ${record ? "updated" : "created"}.`);
    listing.refresh();
  };
  const act = async () => {
    setBusy(true);
    setActionError("");
    try {
      const isCurrent = confirmation.action === "current";
      await api(`/admin/${resource}/${idOf(confirmation.record)}${isCurrent ? "/make-current" : ""}`, { method: isCurrent ? "PATCH" : "DELETE", ...(isCurrent ? { body: {} } : {}) });
      setMessage(isCurrent ? `${titleOf(confirmation.record)} is now the current committee.` : `${titleOf(confirmation.record)} was deleted.`);
      setConfirmation(null);
      if (records.length === 1 && page > 1 && !isCurrent) setPage(page - 1);
      else listing.refresh();
    } catch (failure) { setActionError(failure.message); }
    finally { setBusy(false); }
  };
  const ask = (record, action) => { setActionError(""); setConfirmation({ record, action }); };
  return <>
    <PageHeader title={config.title} description={config.description} action={<button type="button" onClick={() => setForm({ record: null })} className="rounded-xl bg-[#2F6B52] px-4 py-3 text-sm font-semibold text-white hover:bg-[#234F3D]">+ Add {config.singular}</button>} />
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-[#7FB59C]/20 bg-white p-4"><label className="min-w-0 flex-1 text-xs font-semibold text-gray-600">Search {config.title.toLowerCase()}<input type="search" value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} placeholder="Search records…" className="mt-1.5 block w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2F6B52]" /></label><button type="button" onClick={listing.refresh} disabled={listing.loading} className="rounded-xl border border-[#7FB59C]/40 px-4 py-2.5 text-sm font-semibold text-[#2F6B52] hover:bg-[#DCEDE4] disabled:opacity-50">Refresh</button></div>
    <Alert success>{message}</Alert>
    <Alert>{listing.error}</Alert>
    {listing.error && <button type="button" onClick={listing.refresh} className="mb-5 rounded-lg border border-[#7FB59C]/40 px-4 py-2 text-sm">Try again</button>}
    {listing.loading ? <LoadingRows /> : !listing.error && records.length === 0 ? <EmptyState description={resource === "alumni" ? "No approved alumni match your search. Review new profiles in Alumni applications." : "No records match your search. You can add a record using the button above."} /> : !listing.error && <div className="overflow-x-auto rounded-2xl border border-[#7FB59C]/20 bg-white">
      <table className="w-full text-left text-sm"><thead className="border-b border-[#7FB59C]/20 bg-[#DCEDE4]/50 text-xs uppercase tracking-wide text-[#234F3D]"><tr><th className="px-4 py-4">{resource === "sponsors" ? "Company" : "Name / title"}</th>{config.columns.map(([key, label]) => <th key={key} className="px-4 py-4">{label}</th>)}<th className="px-4 py-4">Status</th><th className="px-4 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-100">
        {records.map((record) => <tr key={idOf(record)} className="hover:bg-[#FFFFF3]"><td className="min-w-44 max-w-xs px-4 py-4"><p className="break-words font-semibold text-[#234F3D]">{titleOf(record)}</p></td>{config.columns.map(([key]) => <td key={key} className="max-w-52 px-4 py-4 text-gray-600"><span className="break-words">{displayCell(record, key)}</span></td>)}<td className="px-4 py-4"><StatusBadge value={recordStatus(record, resource)} /></td><td className="px-4 py-4"><div className="flex min-w-32 flex-wrap justify-end gap-2">
          {resource === "committees" && <Link to={`/admin/committees/${idOf(record)}`} className="rounded-lg bg-[#DCEDE4] px-3 py-2 text-xs font-semibold text-[#234F3D]">Members</Link>}
          <button type="button" onClick={() => setForm({ record })} aria-label={`Edit ${titleOf(record)}`} className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200">Edit</button>
          {resource === "committees" && !record.isCurrent && !record.current && <button type="button" onClick={() => ask(record, "current")} className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-800">Make current</button>}
          <button type="button" onClick={() => ask(record, "delete")} aria-label={`Delete ${titleOf(record)}`} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100">Delete</button>
        </div></td></tr>)}
      </tbody></table>
    </div>}
    {!listing.loading && !listing.error && <Pagination meta={listing.meta} page={page} onPageChange={setPage} />}
    {form && <RecordForm title={`${form.record ? "Edit" : "Add"} ${config.singular}`} fields={config.fields} record={form.record} onSave={save} onClose={() => setForm(null)} saveLabel={form.record ? "Save changes" : `Create ${config.singular}`} />}
    {confirmation && <ConfirmDialog title={confirmation.action === "current" ? "Change current committee?" : "Delete this record?"} confirmLabel={confirmation.action === "current" ? "Make current" : "Delete record"} danger={confirmation.action !== "current"} busy={busy} error={actionError} onConfirm={act} onClose={() => { if (!busy) setConfirmation(null); }}><p><strong>{titleOf(confirmation.record)}</strong></p><p className="mt-2">{confirmation.action === "current" ? "The public website will feature this committee. Existing committee history and content associations will stay available." : "This removes the record from the website. This action cannot be undone."}</p></ConfirmDialog>}
  </>;
}
