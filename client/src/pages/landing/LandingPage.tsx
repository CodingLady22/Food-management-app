import { FeaturesGrid } from "./FeaturesGrid";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { PublicNav } from "./PublicNav";
import { SneakPeek } from "./SneakPeek";

export const LandingPage = (): JSX.Element => (
  <>
    <PublicNav />
    <main>
      <Hero />
      <FeaturesGrid />
      <SneakPeek />
    </main>
    <Footer />
  </>
);
