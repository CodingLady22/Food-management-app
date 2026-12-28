import type { ExpiringItemsResponse, ItemDto, ItemRequest, ItemResponse, ItemsResponse } from "../types/api";
import { apiFetch } from "./client";

export const fetchItems = (): Promise<ItemsResponse> => apiFetch<ItemsResponse>("/items");

export const fetchExpiringItems = async (): Promise<ItemDto[]> =>
  (await apiFetch<ExpiringItemsResponse>("/items/expiring")).items;

export const createItem = async (input: ItemRequest): Promise<ItemDto> =>
  (await apiFetch<ItemResponse>("/items", { method: "POST", body: input })).item;

// PUT is a full replace: always send the whole body.
export const updateItem = async ({ id, input }: { id: string; input: ItemRequest }): Promise<ItemDto> =>
  (await apiFetch<ItemResponse>(`/items/${id}`, { method: "PUT", body: input })).item;

export const deleteItem = async (id: string): Promise<void> => {
  await apiFetch<{ ok: true }>(`/items/${id}`, { method: "DELETE" });
};
