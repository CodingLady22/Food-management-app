import { z } from "zod";

// Client-side mirror of server/src/schemas/auth.schemas.ts for instant feedback. The server stays the
// authority — including the reserved Guest identity, which the client deliberately knows nothing about.
const MAX_PASSWORD_BYTES = 72;
const byteLength = (s: string): number => new TextEncoder().encode(s).length;

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Email is required"),
  password: z.string().min(1, "Password is required"),
});

export const signupSchema = z
  .object({
    userName: z.string().trim().min(2, "Username must be at least 2 characters").max(30, "Username must be at most 30 characters"),
    email,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine((p) => byteLength(p) <= MAX_PASSWORD_BYTES, "Password is too long (max 72 bytes)"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
