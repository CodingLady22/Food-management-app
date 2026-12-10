import { Card } from "./Card";

// Stand-in for pages built in later features, so no navbar link 404s.
export const PagePlaceholder = ({ title, text }: { title: string; text: string }): JSX.Element => (
  <>
    <h1 className="mb-6 text-2xl font-bold">{title}</h1>
    <Card>
      <p className="text-text-secondary">{text}</p>
    </Card>
  </>
);
