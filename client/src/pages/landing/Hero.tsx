import { Link } from "react-router";
import { buttonStyles } from "../../components/Button";
import { Container } from "../../components/Container";
import { DemoButton } from "../../components/DemoButton";
import { PhoneVisual } from "./PhoneVisual";

export const Hero = (): JSX.Element => (
  <Container className="pt-8">
    <section className="grid items-center gap-8 rounded-xl bg-mint p-6 md:grid-cols-2 md:p-12">
      <div>
        <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">Waste Less. Taste More.</h1>
        <p className="mt-4 max-w-md text-base text-text-secondary">
          IntelliPantry keeps track of what&apos;s in your kitchen, warns you before food expires, and turns what you have into meals.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/signup" className={buttonStyles("primary")}>
            Get Started Free
          </Link>
          <DemoButton label="Try the Demo" />
        </div>
      </div>
      <PhoneVisual />
    </section>
  </Container>
);
