import type { AuthResponse, LoginRequest, PublicUser, SignupRequest } from "../types/api";
import { apiFetch } from "./client";

export const fetchMe = async (): Promise<PublicUser> => (await apiFetch<AuthResponse>("/auth/me")).user;

export const login = async (input: LoginRequest): Promise<PublicUser> =>
  (await apiFetch<AuthResponse>("/auth/login", { method: "POST", body: input })).user;

export const signup = async (input: SignupRequest): Promise<PublicUser> =>
  (await apiFetch<AuthResponse>("/auth/signup", { method: "POST", body: input })).user;

export const demoLogin = async (): Promise<PublicUser> =>
  (await apiFetch<AuthResponse>("/auth/demo", { method: "POST" })).user;

export const logout = async (): Promise<void> => {
  await apiFetch<{ ok: true }>("/auth/logout", { method: "POST" });
};
