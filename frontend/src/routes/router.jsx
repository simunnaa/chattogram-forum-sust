import { createBrowserRouter, Navigate } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout";
import RouteError from "../pages/RouteError";

const page = (loader) => async () => ({ Component: (await loader()).default });
const resourcePage = (resource) => async () => {
  const { default: ResourcePage } = await import("../pages/admin/ResourcePage");
  return { Component: () => <ResourcePage resource={resource} /> };
};
const applicationPage = (kind) => async () => {
  const { default: Applications } = await import("../pages/admin/Applications");
  return { Component: () => <Applications kind={kind} /> };
};
const routeFallback = <main className="app-state" role="status" aria-live="polite"><p>Loading Chattogram Forum, SUST…</p></main>;
const router = createBrowserRouter([
  {
    path: "/", element: <PublicLayout />, errorElement: <RouteError />, hydrateFallbackElement: routeFallback,
    children: [
      { index: true, lazy: page(() => import("../pages/Home")) },
      { path: "about", lazy: page(() => import("../pages/About")) },
      { path: "advisors", lazy: page(() => import("../pages/Advisors")) },
      { path: "executive-committee", lazy: page(() => import("../pages/ExecutiveCommittee")) },
      { path: "members", lazy: page(() => import("../pages/Members")) },
      { path: "members/apply", element: <Navigate to="/members?apply=1" replace /> },
      { path: "events-notices", lazy: page(() => import("../pages/EventsNotices")) },
      { path: "alumni", lazy: page(() => import("../pages/Alumni")) },
      { path: "gallery", lazy: page(() => import("../pages/Gallery")) },
      { path: "contact", lazy: page(() => import("../pages/Contact")) },
      { path: "developer", lazy: page(() => import("../pages/Developer")) },
      { path: "privacy", lazy: page(() => import("../pages/Privacy")) },
      { path: "*", lazy: page(() => import("../pages/NotFound")) },
    ],
  },
  { path: "/admin/login", lazy: page(() => import("../pages/admin/Login")), errorElement: <RouteError />, hydrateFallbackElement: routeFallback },
  {
    path: "/admin", lazy: page(() => import("../layouts/AdminLayout")), errorElement: <RouteError />, hydrateFallbackElement: routeFallback,
    children: [
      { index: true, lazy: page(() => import("../pages/admin/Dashboard")) },
      { path: "dashboard", element: <Navigate to="/admin" replace /> },
      ...["members", "advisors", "committees", "events-notices", "alumni", "gallery", "sponsors", "hero-slides"].map(resource => ({ path: resource, lazy: resourcePage(resource) })),
      { path: "member-applications", lazy: applicationPage("members") },
      { path: "alumni-applications", lazy: applicationPage("alumni") },
      { path: "committees/:id", lazy: page(() => import("../pages/admin/CommitteeDetails")) },
      { path: "contact", lazy: page(() => import("../pages/admin/ContactInbox")) },
      { path: "profile", lazy: page(() => import("../pages/admin/Profile")) },
      { path: "*", lazy: page(() => import("../pages/NotFound")) },
    ],
  },
]);
export default router;
