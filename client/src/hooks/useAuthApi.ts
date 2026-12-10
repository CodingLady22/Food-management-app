import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import * as authApi from "../api/auth";
import { ApiRequestError } from "../api/client";
import type { LoginRequest, PublicUser, SignupRequest } from "../types/api";
import { keys } from "./queryKeys";

// Current user, or null when logged out. Only a 401 means "logged out" — any other failure throws,
// so the UI can show an error with Retry instead of silently treating the user as logged out.
export const useMe = (): UseQueryResult<PublicUser | null> =>
  useQuery({
    queryKey: keys.me,
    queryFn: async (): Promise<PublicUser | null> => {
      try {
        return await authApi.fetchMe();
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 401) return null;
        throw err;
      }
    },
  });

// Login, signup and demo all end the same way: the user goes into the `me` cache and the route guards redirect.
const useSessionStarter = <TInput>(
  fn: (input: TInput) => Promise<PublicUser>,
): UseMutationResult<PublicUser, Error, TInput> => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (user) => {
      // A session check sent before the cookie existed may still be in flight; its late 401 must not win.
      await queryClient.cancelQueries({ queryKey: keys.me });
      queryClient.setQueryData(keys.me, user);
    },
  });
};

export const useLogin = (): UseMutationResult<PublicUser, Error, LoginRequest> => useSessionStarter(authApi.login);
export const useSignup = (): UseMutationResult<PublicUser, Error, SignupRequest> => useSessionStarter(authApi.signup);
export const useDemoLogin = (): UseMutationResult<PublicUser, Error, void> => useSessionStarter(authApi.demoLogin);

// A full page load, on purpose. Doing this in-app means the route change and the auth change can't land in the
// same render, so one guard or the other redirects to the wrong place. A reload goes to the destination cleanly and also
// drops every cached query, so nothing from this user is left in memory for the next one.
export const useLogout = (destination: "/" | "/signup" = "/"): UseMutationResult<void, Error, void> =>
  useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => window.location.replace(destination),
  });
