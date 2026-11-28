import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";
import { PageSkeleton } from "./PageSkeleton";

// Logged-out pages (/, /login, /signup). Signed-in users go straight to /dashboard — this guard is also
// what moves a user on after login, signup or demo login. If the session check itself fails we still show
// the public page: it is harmless, and ProtectedRoute owns the error-with-Retry experience.
export const GuestOnlyRoute = (): JSX.Element => {
  const auth = useAuth();
  if (auth.status === "loading") return <PageSkeleton />;
  if (auth.status === "authenticated") return <Navigate to="/dashboard" replace />;
  return <Outlet />;
};
