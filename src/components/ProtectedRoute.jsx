import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

// Pages inside this wrapper need a login. `adminOnly` also needs the admin role.
export default function ProtectedRoute({ adminOnly = false }) {
  const { user, booting, isAdmin } = useAuth();
  const location = useLocation();
  if (booting) return <p className="py-20 text-center text-ink/60">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (adminOnly && !isAdmin) return <Navigate to="/app" replace />;
  return <Outlet />;
}

// Login and sign-up pages: if you are already logged in, go straight to the app.
export function GuestRoute() {
  const { user, booting } = useAuth();
  if (booting) return <p className="py-20 text-center text-ink/60">Loading…</p>;
  return user ? <Navigate to="/app" replace /> : <Outlet />;
}
