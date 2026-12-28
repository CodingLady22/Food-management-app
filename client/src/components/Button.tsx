import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";
const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:bg-accent-hover",
  secondary: "border border-border-strong bg-surface text-text-primary hover:bg-surface-secondary",
  ghost: "text-text-secondary hover:text-text-primary",
  danger: "bg-danger text-text-inverse hover:opacity-90",
};

// Exported so <Link> elements can look like buttons without becoming <button>s.
export const buttonStyles = (variant: ButtonVariant = "primary", fullWidth = false): string =>
  `${base} ${variants[variant]}${fullWidth ? " w-full" : ""}`;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; fullWidth?: boolean };

export const Button = ({ variant = "primary", fullWidth = false, className = "", type = "button", ...rest }: ButtonProps): JSX.Element => (
  <button type={type} className={`${buttonStyles(variant, fullWidth)} ${className}`} {...rest} />
);
