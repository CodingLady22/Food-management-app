import { useLogout } from "../hooks/useAuthApi";
import { useToast } from "./Toast";

// Shown under the navbar for the Guest user only (PublicUser.isDemo). The Guest is signed in, so a plain link
// to /signup would be bounced back by GuestOnlyRoute — this ends the demo session first, then opens signup.
export const DemoBanner = (): JSX.Element => {
  const logout = useLogout("/signup");
  const toast = useToast();

  const onClick = (): void => {
    logout.mutate(undefined, { onError: () => toast.show("error", "Couldn't leave the demo. Please try again.") });
  };

  return (
    <div className="bg-cream-yellow px-4 py-2 text-center text-[13px] text-text-primary">
      You&apos;re in demo mode — data resets nightly.{" "}
      <button type="button" onClick={onClick} disabled={logout.isPending} className="font-bold underline disabled:opacity-60">
        Create a free account
      </button>{" "}
      to keep yours.
    </div>
  );
};
