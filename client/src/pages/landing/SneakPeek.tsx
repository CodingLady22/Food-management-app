import { Card } from "../../components/Card";
import { Container } from "../../components/Container";
import { FreshnessPill } from "../../components/FreshnessPill";

// Static sample data — shows what the dashboard looks like, makes no API calls.
const stats = [
  { label: "Items in pantry", value: "24", tint: "bg-mint" },
  { label: "Expiring this week", value: "3", tint: "bg-cream-yellow" },
  { label: "Recipes saved", value: "12", tint: "bg-peach" },
];
const items = [
  { name: "Spinach", qty: "1 bag", daysLeft: 2 },
  { name: "Greek yoghurt", qty: "500 g", daysLeft: 5 },
  { name: "Rice", qty: "2 kg", daysLeft: 180 },
];

export const SneakPeek = (): JSX.Element => (
  <Container className="pt-12">
    <Card className="p-6">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-2xl font-bold">Dashboard Sneak Peek</h2>
        <span className="text-xs text-text-muted">Sample data</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-xl p-5 ${s.tint}`}>
            <p className="text-[28px] font-bold leading-none">{s.value}</p>
            <p className="mt-1 text-text-secondary">{s.label}</p>
          </div>
        ))}
      </div>
      {/* Below 768px the table becomes stacked cards (ui-rules.md). */}
      <ul className="mt-6 flex flex-col gap-3 md:hidden">
        {items.map((i) => (
          <li key={i.name} className="flex items-center justify-between rounded-lg border border-border p-3">
            <div>
              <p className="font-semibold">{i.name}</p>
              <p className="text-xs text-text-muted">{i.qty}</p>
            </div>
            <FreshnessPill daysLeft={i.daysLeft} />
          </li>
        ))}
      </ul>
      <table className="mt-6 hidden w-full text-left md:table">
        <thead>
          <tr className="text-xs font-semibold text-text-secondary">
            <th className="py-2 font-semibold">Item</th>
            <th className="py-2 font-semibold">Quantity</th>
            <th className="py-2 text-right font-semibold">Freshness</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.name} className="border-t border-border">
              <td className="py-3 font-semibold">{i.name}</td>
              <td className="py-3 text-text-secondary">{i.qty}</td>
              <td className="py-3 text-right">
                <FreshnessPill daysLeft={i.daysLeft} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  </Container>
);
