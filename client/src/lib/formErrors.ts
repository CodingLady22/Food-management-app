import type { ZodError } from "zod";
import { ApiRequestError } from "../api/client";

export type FieldErrors = Record<string, string>;

// First message per top-level field.
export const fromZod = (error: ZodError): FieldErrors => {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    if (field && !(field in out)) out[field] = issue.message;
  }
  return out;
};

// 400 → inline field messages. Everything else (401/409/429/5xx/network) → one form-level message.
export const describeError = (err: unknown): { fields: FieldErrors; message: string | null } => {
  if (err instanceof ApiRequestError) {
    if (err.status === 400 && err.fields.length > 0) {
      const fields: FieldErrors = {};
      for (const f of err.fields) if (!(f.field in fields)) fields[f.field] = f.message;
      return { fields, message: null };
    }
    return { fields: {}, message: err.message };
  }
  return { fields: {}, message: "Something went wrong. Please try again." };
};
