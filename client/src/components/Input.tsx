import { useId, type InputHTMLAttributes } from "react";
import { FieldError } from "./FieldError";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & { label: string; error?: string | undefined };

export const Input = ({ label, error, className = "", ...rest }: InputProps): JSX.Element => {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-text-secondary">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-md border bg-surface px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted ${
          error ? "border-danger" : "border-border-strong"
        } ${className}`}
        {...rest}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
};
