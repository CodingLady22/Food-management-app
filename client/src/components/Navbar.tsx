import { Container } from "./Container";
import { Logo } from "./Logo";
import { NavItems } from "./NavItems";
import { ProfileMenu } from "./ProfileMenu";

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
