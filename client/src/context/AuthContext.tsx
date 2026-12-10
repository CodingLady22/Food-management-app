import { createContext, useContext, type ReactNode } from "react";
import { useMe } from "../hooks/useAuthApi";
import type { PublicUser } from "../types/api";

export type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: PublicUser }
  | { status: "error"; retry: () => void; retrying: boolean };

const AuthContext = createContext<AuthState | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }): JSX.Element => {
  const me = useMe();

  let state: AuthState;
  if (me.data !== undefined) {
    // Known answer wins — a failed background refetch must not log a signed-in user out.
    state = me.data ? { status: "authenticated", user: me.data } : { status: "unauthenticated" };
  } else if (me.errorUpdateCount > 0) {
    // Stay in "error" while refetching. With no data, a refetch resets the query to pending, and treating that
    // as "loading" would unmount the page (wiping a half-filled form) and hide the Retrying state.
    state = { status: "error", retry: () => void me.refetch(), retrying: me.isFetching };
  } else {
    state = { status: "loading" };
  }

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthState => {
  const state = useContext(AuthContext);
  if (!state) throw new Error("useAuth must be used inside <AuthProvider>");
  return state;
};
