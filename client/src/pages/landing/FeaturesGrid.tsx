import { Card } from "../../components/Card";
import { Container } from "../../components/Container";

const features = [
  { icon: "📷", title: "AI Scan", text: "Photograph your groceries or a receipt and review what the AI found before anything is saved.", tint: "bg-ai-light" },
  { icon: "🍳", title: "Fridge Chef", text: "Snap your fridge and get recipes that use up what's about to expire.", tint: "bg-mint" },
  { icon: "⏰", title: "Expiry Alerts", text: "See days left at a glance, with clear warnings a week out.", tint: "bg-cream-yellow" },
  { icon: "📖", title: "Recipe Sharing", text: "Save your own recipes and browse ones shared by others.", tint: "bg-peach" },
];

export const FeaturesGrid = (): JSX.Element => (
  <Container className="pt-12">
    <h2 className="mb-6 text-2xl font-bold">Everything you need to waste less</h2>
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {features.map((f) => (
        <Card key={f.title}>
          <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-lg text-xl ${f.tint}`} aria-hidden="true">
            {f.icon}
          </div>
          <h3 className="text-[17px] font-bold">{f.title}</h3>
          <p className="mt-1 text-text-secondary">{f.text}</p>
        </Card>
      ))}
    </div>
  </Container>
);
