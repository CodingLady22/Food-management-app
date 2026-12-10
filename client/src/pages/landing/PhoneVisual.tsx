// Static, decorative preview of the scan flow — built from UI pieces, not an image. Sample data only.
const rows = [
  { name: "Spinach", detail: "1 bag", hint: null },
  { name: "Greek yoghurt", detail: "500 g", hint: null },
  { name: "Chicken breast", detail: "2 pcs", hint: "check this" },
];

export const PhoneVisual = (): JSX.Element => (
  <div aria-hidden="true" className="mx-auto w-64 rounded-[2rem] border-4 border-text-primary bg-surface p-4 shadow-card">
    <div className="mb-3 flex items-center justify-between">
      <span className="text-sm font-bold">Snap to Add</span>
      <span className="rounded-full bg-ai-light px-2 py-0.5 text-xs font-semibold text-ai">AI</span>
    </div>
    <div className="mb-3 flex h-24 items-center justify-center rounded-lg bg-mint text-4xl">🛒</div>
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.name} className={`flex items-center justify-between rounded-md px-3 py-2 text-xs ${r.hint ? "bg-cream-yellow" : "bg-surface-secondary"}`}>
          <span className="font-semibold">{r.name}</span>
          <span className="text-text-secondary">{r.hint ?? r.detail}</span>
        </li>
      ))}
    </ul>
    <div className="mt-3 rounded-md bg-accent py-2 text-center text-xs font-semibold text-accent-foreground">Add 3 items to pantry</div>
  </div>
);
