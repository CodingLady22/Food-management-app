import { Link } from "react-router";

// Shown under the navbar for the Guest user only (PublicUser.isDemo).
export const DemoBanner = (): JSX.Element => (
  <div className="bg-cream-yellow py-2 text-center text-[13px] text-text-primary">
    You&apos;re in demo mode — data resets nightly.{" "}
    <Link to="/signup" className="font-bold underline">
      Create a free account
    </Link>{" "}
    to keep yours.
  </div>
);
