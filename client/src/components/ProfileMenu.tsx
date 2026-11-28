import { useEffect, useRef, useState } from "react";
import { useLogout } from "../hooks/useAuthApi";
import { Button } from "./Button";
import { useToast } from "./Toast";

export const ProfileMenu = ({ userName }: { userName: string }): JSX.Element => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const logout = useLogout();
  const toast = useToast();

  const onLogout = (): void => {
    logout.mutate(undefined, { onError: () => toast.show("error", "Couldn't log you out. Please try again.") });
  };

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent): void => {
      if (ref.current && e.target instanceof Node && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-text-primary hover:bg-surface-secondary"
      >
        <span aria-hidden="true">👤</span>
        <span className="max-w-32 truncate">{userName}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-44 rounded-lg border border-border bg-surface p-2 shadow-card">
          <Button variant="ghost" fullWidth onClick={onLogout} disabled={logout.isPending}>
            {logout.isPending ? "Logging out…" : "Log out"}
          </Button>
        </div>
      )}
    </div>
  );
};
