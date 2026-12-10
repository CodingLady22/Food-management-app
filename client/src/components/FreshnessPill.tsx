// The signature days-left pill: solid fills, always with text (never colour alone). ui-tokens.md.
const style = (daysLeft: number): { classes: string; label: string } => {
  if (daysLeft <= 0) return { classes: "bg-danger text-text-inverse", label: "Expired" };
  const label = `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`;
  if (daysLeft <= 3) return { classes: "bg-danger text-text-inverse", label };
  if (daysLeft <= 7) return { classes: "bg-warning text-warning-text", label };
  return { classes: "bg-fresh text-text-inverse", label };
};

export const FreshnessPill = ({ daysLeft }: { daysLeft: number }): JSX.Element => {
  const { classes, label } = style(daysLeft);
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${classes}`}>{label}</span>;
};
