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
    {/* pt-1: the scroll box clips vertically too, so leave room for the 4px focus ring (-mt-1 keeps spacing). */}
    <NavItems className="-mt-1 flex items-center gap-6 overflow-x-auto px-4 pt-1 pb-3 md:hidden" />
  </header>
);
