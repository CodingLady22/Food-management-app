import { PagePlaceholder } from "../../components/PagePlaceholder";
import { useAuth } from "../../context/AuthContext";

export const DashboardPage = (): JSX.Element => {
  const auth = useAuth();
  const name = auth.status === "authenticated" ? auth.user.userName : "";
  return <PagePlaceholder title="Inventory" text={`Welcome, ${name}. Your pantry will appear here soon.`} />;
};
