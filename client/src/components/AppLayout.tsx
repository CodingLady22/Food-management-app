import { Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";
import { Container } from "./Container";
import { DemoBanner } from "./DemoBanner";
import { Navbar } from "./Navbar";

// Shell for every logged-in page. Rendered inside ProtectedRoute, so the user is always present.
export const AppLayout = (): JSX.Element | null => {
  const auth = useAuth();
  if (auth.status !== "authenticated") return null;
  return (
    <>
      <Navbar userName={auth.user.userName} />
      {auth.user.isDemo && <DemoBanner />}
      <main>
        <Container className="py-8">
          <Outlet />
        </Container>
      </main>
    </>
  );
};
