import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router";
import { ApiRequestError } from "./api/client";
import { App } from "./App";
import { ToastProvider } from "./components/Toast";
import { AuthProvider } from "./context/AuthContext";
import { keys } from "./hooks/queryKeys";
import "./index.css";

// networkMode "always": the default pauses requests while offline, leaving buttons stuck on "Logging in…" and
// sending the request later. Let fetch fail instead, so the user sees "Can't reach the server".
// Any data request that comes back 401 means the session is gone: flip `me` to null so the route guards redirect
// to /login at once. The `me` query itself is excluded (it already turns a 401 into null). A wrong-password login
// is a 401 too, but `me` is already null then, so it changes nothing.
const handleUnauthorized = (error: unknown): void => {
  if (!(error instanceof ApiRequestError) || error.status !== 401) return;
  queryClient.setQueryData(keys.me, null);
  // Unlike logout there is no page reload here, so drop every other cached query: whoever logs in next on this
  // tab (a different user, or the demo) must not see the previous user's pantry from the 30s staleTime cache.
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== keys.me[0] });
};

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.queryKey[0] !== keys.me[0]) handleUnauthorized(error);
    },
  }),
  mutationCache: new MutationCache({ onError: handleUnauthorized }),
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, networkMode: "always" },
    mutations: { networkMode: "always" },
  },
});

const container = document.getElementById("root");
if (!container) throw new Error("Root element not found");

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
