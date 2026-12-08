import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

// Pages inside this wrapper need a login. `adminOnly` needs admin, `roles={["admin","manager"]}` needs one of those roles.
export default function ProtectedRoute({ adminOnly = false, roles = null }) {
  const { user, booting, isAdmin } = useAuth();
  const location = useLocation();
  if (booting) return <p className="py-20 text-center text-ink/60">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (adminOnly && !isAdmin) return <Navigate to="/app" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return <Outlet />;
}

// Login and sign-up pages: if you are already logged in, go straight to the app.
export function GuestRoute() {
  const { user, booting } = useAuth();
  if (booting) return <p className="py-20 text-center text-ink/60">Loading…</p>;
  return user ? <Navigate to="/app" replace /> : <Outlet />;
}
