import { Link } from "react-router";
import { buttonStyles } from "../../components/Button";
import { Card } from "../../components/Card";

export const NotFoundPage = (): JSX.Element => (
  <main className="flex min-h-screen items-center justify-center px-4">
    <Card className="max-w-md text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-text-secondary">That page doesn&apos;t exist.</p>
      <Link to="/" className={`${buttonStyles("primary")} mt-4`}>
        Back to home
      </Link>
    </Card>
  </main>
);
