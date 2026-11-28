import { Container } from "../../components/Container";
import { Logo } from "../../components/Logo";

export const Footer = (): JSX.Element => (
  <footer className="mt-16 border-t border-border bg-surface py-6">
    <Container className="flex flex-wrap items-center justify-between gap-2">
      <Logo />
      <p className="text-xs text-text-muted">© {new Date().getFullYear()} IntelliPantry</p>
    </Container>
  </footer>
);
