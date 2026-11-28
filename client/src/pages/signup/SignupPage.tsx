import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router";
import { AuthCard } from "../../components/AuthCard";
import { Button } from "../../components/Button";
import { DemoButton } from "../../components/DemoButton";
import { FormError } from "../../components/FormError";
import { Input } from "../../components/Input";
import { OrDivider } from "../../components/OrDivider";
import { useSignup } from "../../hooks/useAuthApi";
import { describeError, fromZod, type FieldErrors } from "../../lib/formErrors";
import { signupSchema } from "../../schemas/auth";

export const SignupPage = (): JSX.Element => {
  const signup = useSignup();
  const [values, setValues] = useState({ userName: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const set = (field: keyof typeof values): ((e: ChangeEvent<HTMLInputElement>) => void) => (e) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  // On success the server has logged the user in; GuestOnlyRoute redirects to /dashboard.
  const onSubmit = (e: FormEvent): void => {
    e.preventDefault();
    setFormError(null);
    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fromZod(parsed.error));
      return;
    }
    setErrors({});
    // Send the raw values: the server normalises (trim/lowercase) and enforces the real rules.
    signup.mutate(values, {
      onError: (err) => {
        const { fields, message } = describeError(err);
        setErrors(fields);
        setFormError(message);
      },
    });
  };

  return (
    <AuthCard heading="Create your account">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
        <FormError message={formError} />
        <Input label="Username" autoComplete="username" value={values.userName} onChange={set("userName")} error={errors.userName} />
        <Input label="Email" type="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
        <Input label="Password" type="password" autoComplete="new-password" value={values.password} onChange={set("password")} error={errors.password} />
        <Input label="Confirm password" type="password" autoComplete="new-password" value={values.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} />
        <Button type="submit" fullWidth disabled={signup.isPending}>
          {signup.isPending ? "Creating account…" : "Sign up"}
        </Button>
      </form>
      <p className="mt-4 text-center text-text-secondary">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-accent hover:underline">
          Log in
        </Link>
      </p>
      <OrDivider />
      <DemoButton label="Try the demo instead" fullWidth />
    </AuthCard>
  );
};
