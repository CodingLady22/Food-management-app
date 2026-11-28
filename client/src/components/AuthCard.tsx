import type { ReactNode } from "react";
import { Card } from "./Card";
import { Logo } from "./Logo";

// Centred card (max 420px) on cream — shared by /login and /signup.
export const AuthCard = ({ heading, children }: { heading: string; children: ReactNode }): JSX.Element => (
  <main className="flex min-h-screen items-center justify-center px-4 py-10">
    <Card className="w-full max-w-[420px] p-6">
      <div className="mb-4 flex justify-center">
        <Logo />
      </div>
      <h1 className="mb-5 text-center text-2xl font-bold">{heading}</h1>
      {children}
    </Card>
  </main>
);
