import { useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AdminSidebar from "../components/admin/AdminSidebar";

export default function AdminLayout() {
  const { admin, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  if (loading) return <div role="status" className="flex min-h-screen items-center justify-center bg-[#FFFFF3] p-8 text-[#2F6B52]">Checking your admin session…</div>;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
  const handleLogout = async () => {
    setLoggingOut(true);
    setError("");
    try { await logout(); navigate("/admin/login", { replace: true }); }
    catch (failure) { setError(failure.message); }
    finally { setLoggingOut(false); }
  };
  return <div className="min-h-screen bg-[#FFFFF3] text-gray-800 lg:flex">
    <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Skip to main content</a>
    <AdminSidebar onLogout={handleLogout} loggingOut={loggingOut} admin={admin} />
    <main id="admin-main" className="min-w-0 flex-1 p-4 pb-12 sm:p-7 lg:p-10">
      {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
      <Outlet />
    </main>
  </div>;
}
