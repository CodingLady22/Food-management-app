import { Link } from "react-router";
import { buttonStyles } from "../../components/Button";
import { Container } from "../../components/Container";
import { Logo } from "../../components/Logo";

export const PublicNav = (): JSX.Element => (
  <header className="sticky top-0 z-40 border-b border-border bg-surface">
    <Container className="flex h-16 items-center justify-between">
      <Logo />
      <div className="flex items-center gap-2">
        <Link to="/login" className={buttonStyles("ghost")}>
          Log in
        </Link>
        <Link to="/signup" className={buttonStyles("primary")}>
          Sign up
        </Link>
      </div>
    </Container>
  </header>
);
