import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";
import { ErrorCard } from "./ErrorCard";
import { PageSkeleton } from "./PageSkeleton";

// Logged-in only. Only a 401 (unauthenticated) redirects; a server or network failure shows Retry instead.
export const ProtectedRoute = (): JSX.Element => {
  const auth = useAuth();
  switch (auth.status) {
    case "loading":
      return <PageSkeleton />;
    case "error":
      return <ErrorCard onRetry={auth.retry} retrying={auth.retrying} />;
    case "unauthenticated":
      return <Navigate to="/login" replace />;
    case "authenticated":
      return <Outlet />;
  }
};
