// All TanStack Query keys live here. Add the rest (recipes, notes…) as those features land.
export const keys = {
  me: ["me"] as const,
  items: ["items"] as const,
  itemsExpiring: ["items", "expiring"] as const,
};
