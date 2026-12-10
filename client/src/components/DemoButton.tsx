import { ApiRequestError } from "../api/client";
import { useDemoLogin } from "../hooks/useAuthApi";
import { Button, type ButtonVariant } from "./Button";
import { useToast } from "./Toast";

// "Try the demo" — logs in as the shared Guest. On success the route guards take the user to /dashboard.
export const DemoButton = ({ label, variant = "secondary", fullWidth = false }: { label: string; variant?: ButtonVariant; fullWidth?: boolean }): JSX.Element => {
  const demo = useDemoLogin();
  const toast = useToast();

  const onClick = (): void => {
    demo.mutate(undefined, {
      onError: (err) => toast.show("error", err instanceof ApiRequestError ? err.message : "Couldn't start the demo. Please try again."),
    });
  };

  return (
    <Button variant={variant} fullWidth={fullWidth} onClick={onClick} disabled={demo.isPending}>
      {demo.isPending ? "Starting demo…" : label}
    </Button>
  );
};
