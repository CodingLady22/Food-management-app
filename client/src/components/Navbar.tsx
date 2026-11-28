import { NavLink } from "react-router";
import { Container } from "./Container";
import { Logo } from "./Logo";
import { ProfileMenu } from "./ProfileMenu";

const links = [
  { to: "/dashboard", label: "Inventory" },
  { to: "/fridge-chef", label: "Fridge Chef" },
  { to: "/recipes", label: "Recipes" },
  { to: "/notes", label: "Notes" },
];

const linkClass = ({ isActive }: { isActive: boolean }): string =>
  `text-sm font-semibold ${isActive ? "text-accent underline decoration-2 underline-offset-8" : "text-text-secondary hover:text-text-primary"}`;

const NavItems = ({ className }: { className: string }): JSX.Element => (
  <nav aria-label="Main" className={className}>
    {links.map((l) => (
      <NavLink key={l.to} to={l.to} className={linkClass}>
        {l.label}
      </NavLink>
    ))}
  </nav>
);

// Logged-in navbar: logo + the four app links + profile menu. Links drop to a second row on mobile.
export const Navbar = ({ userName }: { userName: string }): JSX.Element => (
  <header className="sticky top-0 z-40 border-b border-border bg-surface">
    <Container className="flex h-16 items-center justify-between">
      <div className="flex items-center gap-8">
        <Logo />
        <NavItems className="hidden items-center gap-6 md:flex" />
      </div>
      <ProfileMenu userName={userName} />
    </Container>
    <NavItems className="flex items-center gap-6 overflow-x-auto px-4 pb-3 md:hidden" />
  </header>
);
