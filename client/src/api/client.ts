import type { ApiError } from "../types/api";

// Typed failure for every non-2xx response and for network errors (status 0).
// `fields` carries the per-field messages from 400 validation responses.
export class ApiRequestError extends Error {
  readonly status: number;
  readonly fields: NonNullable<ApiError["fields"]>;

  constructor(status: number, message: string, fields: ApiError["fields"] = []) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.fields = fields ?? [];
  }
}

const isApiError = (body: unknown): body is ApiError =>
  typeof body === "object" && body !== null && typeof (body as { error?: unknown }).error === "string";
// ^ the cast only reads `error` off an already-narrowed object so its type can be checked.

// The only place in the client that calls fetch. Same-origin cookie auth (the dev proxy keeps it same-origin).
export const apiFetch = async <T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: init.method ?? "GET",
      credentials: "same-origin",
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiRequestError(0, "Can't reach the server. Check your connection and try again.");
  }

  // undefined = not JSON at all (every endpoint returns a JSON object).
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    if (isApiError(body)) throw new ApiRequestError(response.status, body.error, body.fields);
    throw new ApiRequestError(response.status, "Something went wrong. Please try again.");
  }
  if (body === undefined) {
    throw new ApiRequestError(response.status, "The server sent an unexpected response. Please try again.");
  }
  // The server contract (types/api.ts) defines T for each endpoint; fetch gives us unknown JSON.
  return body as T;
};
