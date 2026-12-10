import { useEffect, useRef } from "react";
import { Button } from "./Button";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// Native <dialog>: showModal() gives the focus trap, Esc to close and the backdrop for free.
export const ConfirmDialog = ({ open, title, message, confirmLabel, busy = false, onConfirm, onCancel }: ConfirmDialogProps): JSX.Element => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(event) => {
        event.preventDefault(); // let the parent's state close it
        if (!busy) onCancel();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !busy) onCancel(); // click on the backdrop
      }}
      className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-border bg-surface p-0 shadow-card backdrop:bg-black/40"
    >
      <div className="p-5">
        <h2 id="confirm-title" className="text-[17px] font-bold">
          {title}
        </h2>
        <p className="mt-2 text-sm text-text-secondary">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
};
