import { Button } from "./Button";
import { Card } from "./Card";

// Query errors: "Something went wrong" + Retry (ui-rules.md states).
export const ErrorCard = ({ message, onRetry, retrying = false }: { message?: string; onRetry: () => void; retrying?: boolean }): JSX.Element => (
  <Card role="alert" className="mx-auto mt-16 max-w-md text-center">
    <h2 className="text-[17px] font-bold">Something went wrong</h2>
    <p className="mt-2 text-text-secondary">{message ?? "We couldn't load this. Check your connection and try again."}</p>
    <Button className="mt-4" onClick={onRetry} disabled={retrying}>
      {retrying ? "Retrying…" : "Retry"}
    </Button>
  </Card>
);
