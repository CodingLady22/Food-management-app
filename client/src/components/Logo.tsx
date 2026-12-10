import { Link } from "react-router";

export const Logo = ({ className = "" }: { className?: string }): JSX.Element => (
  <Link to="/" className={`inline-flex items-center gap-2 text-lg font-extrabold text-text-primary ${className}`}>
    <span aria-hidden="true">🥑</span>
    IntelliPantry
  </Link>
);
