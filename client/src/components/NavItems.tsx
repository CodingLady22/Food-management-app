import { NavLink } from "react-router";

const links = [
  { to: "/dashboard", label: "Inventory" },
  { to: "/fridge-chef", label: "Fridge Chef" },
  { to: "/recipes", label: "Recipes" },
  { to: "/notes", label: "Notes" },
];

const linkClass = ({ isActive }: { isActive: boolean }): string =>
  `text-sm font-semibold ${isActive ? "text-accent underline decoration-2 underline-offset-8" : "text-text-secondary hover:text-text-primary"}`;

export const NavItems = ({ className }: { className: string }): JSX.Element => (
  <nav aria-label="Main" className={className}>
    {links.map((l) => (
      <NavLink key={l.to} to={l.to} className={linkClass}>
        {l.label}
      </NavLink>
    ))}
  </nav>
);
