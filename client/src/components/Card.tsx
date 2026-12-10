import type { HTMLAttributes } from "react";

// White card on cream — the base block for all content (ui-rules.md signature pattern 3).
export const Card = ({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>): JSX.Element => (
  <div className={`rounded-xl border border-border bg-surface p-5 shadow-card ${className}`} {...rest} />
);
