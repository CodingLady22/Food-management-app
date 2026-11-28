import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router";
import { AuthCard } from "../../components/AuthCard";
import { Button } from "../../components/Button";
import { DemoButton } from "../../components/DemoButton";
import { FormError } from "../../components/FormError";
import { Input } from "../../components/Input";
import { OrDivider } from "../../components/OrDivider";
import { useLogin } from "../../hooks/useAuthApi";
import { describeError, fromZod, type FieldErrors } from "../../lib/formErrors";
import { loginSchema } from "../../schemas/auth";

export const LoginPage = (): JSX.Element => {
  const login = useLogin();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const set = (field: keyof typeof values): ((e: ChangeEvent<HTMLInputElement>) => void) => (e) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  // On success the `me` cache is filled and GuestOnlyRoute redirects to /dashboard.
  const onSubmit = (e: FormEvent): void => {
    e.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fromZod(parsed.error));
      return;
    }
    setErrors({});
    login.mutate(parsed.data, {
      onError: (err) => {
        const { fields, message } = describeError(err);
        setErrors(fields);
        setFormError(message);
      },
    });
  };

  return (
    <AuthCard heading="Welcome back">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
        <FormError message={formError} />
        <Input label="Email" type="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
        <Input label="Password" type="password" autoComplete="current-password" value={values.password} onChange={set("password")} error={errors.password} />
        <Button type="submit" fullWidth disabled={login.isPending}>
          {login.isPending ? "Logging in…" : "Log in"}
        </Button>
      </form>
      <p className="mt-4 text-center text-text-secondary">
        No account?{" "}
        <Link to="/signup" className="font-semibold text-accent hover:underline">
          Sign up
        </Link>
      </p>
      <OrDivider />
      <DemoButton label="Try the demo instead" fullWidth />
    </AuthCard>
  );
};
