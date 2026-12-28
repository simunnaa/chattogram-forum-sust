import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import useAdminQuery from "../../components/admin/useAdminQuery";
import { Alert, EmptyState, LoadingRows, PageHeader, StatusBadge } from "../../components/admin/AdminUI";

const countCards = [
  ["members", "Members", "/admin/members"],
  ["pendingMemberApplications", "Membership applications", "/admin/member-applications"],
  ["pendingAlumni", "Alumni awaiting review", "/admin/alumni-applications"],
  ["unreadContacts", "Unread messages", "/admin/contact"],
  ["alumni", "Approved alumni", "/admin/alumni"],
  ["committees", "Committees", "/admin/committees"],
  ["eventsNotices", "Events, notices & activities", "/admin/events-notices"],
  ["gallery", "Gallery photographs", "/admin/gallery"],
];

export default function Dashboard() {
  const { admin } = useAuth();
  const { data, loading, error, refresh } = useAdminQuery("/admin/dashboard");
  return <>
    <PageHeader title={`Welcome, ${admin?.name || admin?.username || "Administrator"}.`} description="A live overview of your Forum. Review applications, publish updates and keep the community connected." action={<button onClick={refresh} disabled={loading} className="rounded-xl border border-[#7FB59C]/40 bg-white px-4 py-2.5 text-sm font-semibold text-[#2F6B52] disabled:opacity-50">Refresh overview</button>} />
    <Alert>{error}</Alert>
    {loading ? <LoadingRows label="Loading the overview…" /> : error ? null : <>
      <section aria-label="Website statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{countCards.map(([key, label, to]) => <Link key={key} to={to} className="rounded-2xl border border-[#7FB59C]/25 bg-white p-5 shadow-sm transition hover:border-[#5C9A81]"><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p><p className="mt-4 text-4xl font-bold text-[#234F3D]">{data?.counts?.[key] ?? 0}</p><p className="mt-4 text-xs font-semibold text-[#5C9A81]">Manage →</p></Link>)}</section>
      <div className="mt-7 grid gap-6 xl:grid-cols-2"><section className="rounded-2xl border border-[#7FB59C]/20 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold text-[#234F3D]">Recent applications</h2><Link to="/admin/member-applications" className="text-xs font-semibold text-[#2F6B52]">Review membership →</Link></div>{!data?.recentApplications?.length ? <p className="py-8 text-sm text-gray-500">No applications yet.</p> : <ul className="mt-3 divide-y divide-gray-100">{data.recentApplications.map((item) => <li key={item._id || item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-medium text-gray-800">{item.name}</p><p className="mt-1 text-xs text-gray-500">{item.type === "alumni" ? "Alumni profile" : "Membership application"}</p></div><StatusBadge value={item.status || "pending"} /></li>)}</ul>}</section>
      <section className="rounded-2xl border border-[#7FB59C]/20 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold text-[#234F3D]">Recent messages</h2><Link to="/admin/contact" className="text-xs font-semibold text-[#2F6B52]">Open inbox →</Link></div>{!data?.recentContacts?.length ? <p className="py-8 text-sm text-gray-500">Your inbox is empty.</p> : <ul className="mt-3 divide-y divide-gray-100">{data.recentContacts.map((item) => <li key={item._id || item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="break-words font-medium text-gray-800">{item.subject}</p><p className="mt-1 text-xs text-gray-500">From {item.name}</p></div><StatusBadge value={item.isRead ? "read" : "unread"} /></li>)}</ul>}</section></div>
      <section className="mt-7 rounded-2xl bg-[#DCEDE4]/70 p-6"><h2 className="text-lg font-bold text-[#234F3D]">What would you like to update?</h2><div className="mt-4 flex flex-wrap gap-3"><Link to="/admin/events-notices" className="rounded-xl bg-[#2F6B52] px-4 py-3 text-sm font-semibold text-white">Publish a community update</Link><Link to="/admin/gallery" className="rounded-xl border border-[#7FB59C]/40 bg-white px-4 py-3 text-sm font-semibold text-[#234F3D]">Add a gallery photograph</Link><Link to="/" className="rounded-xl border border-[#7FB59C]/40 bg-white px-4 py-3 text-sm font-semibold text-[#234F3D]">Visit the public website</Link></div></section>
    </>}
    {!loading && !error && !data && <EmptyState title="The overview is unavailable" description="Refresh to load the latest statistics." />}
  </>;
}
