import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../services/apiClient";
import useAdminQuery from "../../components/admin/useAdminQuery";
import { committeeMemberFields } from "../../components/admin/adminResources";
import RecordForm from "../../components/admin/RecordForm";
import { Alert, ConfirmDialog, EmptyState, LoadingRows, PageHeader, StatusBadge } from "../../components/admin/AdminUI";

const memberId = (member) => member._id || member.id;
const memberBody = (member) => {
  const body = Object.fromEntries(committeeMemberFields.filter((field) => member[field.name] !== undefined).map((field) => [field.name, member[field.name]]));
  if (member.memberId) body.memberId = member.memberId;
  if (member._id) body._id = member._id;
  else if (member.id) body.id = member.id;
  return body;
};

export default function CommitteeDetails() {
  const { id } = useParams();
  const committee = useAdminQuery(`/admin/committees/${id}`);
  const [form, setForm] = useState(null);
  const [remove, setRemove] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const members = committee.data?.members || [];
  const save = async (body) => {
    const current = form?.member;
    const next = current ? members.map((member) => memberId(member) === memberId(current) ? { ...memberBody(member), ...body } : memberBody(member)) : [...members.map(memberBody), body];
    await api(`/admin/committees/${id}`, { method: "PATCH", body: { members: next, ...(committee.data?.version !== undefined ? { expectedVersion: committee.data.version } : {}) } });
    setMessage(`${body.name}'s committee assignment was saved.`);
    committee.refresh();
  };
  const deleteMember = async () => {
    setBusy(true);
    setError("");
    try {
      await api(`/admin/committees/${id}`, { method: "PATCH", body: { members: members.filter((member) => memberId(member) !== memberId(remove)).map(memberBody), ...(committee.data?.version !== undefined ? { expectedVersion: committee.data.version } : {}) } });
      setMessage(`${remove.name}'s assignment was removed from this committee.`);
      setRemove(null);
      committee.refresh();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <>
    <Link to="/admin/committees" className="mb-5 inline-block text-sm font-semibold text-[#2F6B52]">← All committees</Link>
    <PageHeader title={committee.data?.name || "Committee members"} description={committee.data ? `Tenure ${committee.data.term}. These assignments belong to this committee and preserve its historical membership.` : "Manage the people serving on this executive committee."} action={committee.data && <button type="button" onClick={() => setForm({ member: null })} disabled={committee.loading} className="rounded-xl bg-[#2F6B52] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">+ Add committee member</button>} />
    {(committee.data?.isCurrent || committee.data?.current) && <div className="mb-4"><StatusBadge value="current" /></div>}
    <Alert success>{message}</Alert><Alert>{committee.error}</Alert>
    {committee.loading ? <LoadingRows /> : !committee.error && members.length === 0 ? <EmptyState title="No committee members yet" description="Add the President, General Secretary and other executive members to complete this committee." /> : !committee.error && <div className="grid gap-4 xl:grid-cols-2">{[...members].sort((a, b) => (a.order || 0) - (b.order || 0)).map((member) => <article key={memberId(member)} className="rounded-2xl border border-[#7FB59C]/20 bg-white p-5"><div className="flex gap-4">{member.image && <img src={member.image} alt="" onError={(event) => { event.currentTarget.hidden = true; }} className="h-16 w-16 shrink-0 rounded-xl object-cover" />}<div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-[#5C9A81]">{member.position}</p><h2 className="mt-1 break-words text-lg font-bold text-[#234F3D]">{member.name}</h2><p className="mt-1 text-sm text-gray-500">{member.department} · {member.session}</p></div></div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4"><span className="text-xs text-gray-500">Display order {member.order || 0}</span><div className="flex gap-2"><button type="button" onClick={() => setForm({ member })} className="rounded-lg bg-[#DCEDE4] px-3 py-2 text-xs font-semibold text-[#234F3D]">Edit assignment</button><button type="button" onClick={() => { setError(""); setRemove(member); }} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Remove</button></div></div></article>)}</div>}
    {committee.error && <button type="button" onClick={committee.refresh} className="rounded-xl border border-[#7FB59C]/40 px-4 py-2.5 text-sm">Try again</button>}
    {form && <RecordForm title={form.member ? "Edit committee assignment" : "Add committee member"} fields={committeeMemberFields} record={form.member} onSave={save} onClose={() => setForm(null)} saveLabel="Save assignment" />}
    {remove && <ConfirmDialog title="Remove committee assignment?" confirmLabel="Remove assignment" busy={busy} error={error} onConfirm={deleteMember} onClose={() => { if (!busy) setRemove(null); }}><p>This removes <strong>{remove.name}</strong> from {committee.data.name}. Other committees and the public member directory are unchanged.</p></ConfirmDialog>}
  </>;
}
