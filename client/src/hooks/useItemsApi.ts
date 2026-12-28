import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import * as itemsApi from "../api/items";
import type { ItemDto, ItemRequest, ItemsResponse } from "../types/api";
import { keys } from "./queryKeys";

export const useItems = (): UseQueryResult<ItemsResponse> => useQuery({ queryKey: keys.items, queryFn: itemsApi.fetchItems });

export const useExpiringItems = (): UseQueryResult<ItemDto[]> =>
  useQuery({ queryKey: keys.itemsExpiring, queryFn: itemsApi.fetchExpiringItems });

// Every mutation refreshes both lists: the expiring list and the dashboard's expiring count depend on any change.
// keys.itemsExpiring sits under keys.items, so invalidating the parent key covers both.
const useInvalidateItems = (): (() => Promise<void>) => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: keys.items });
};

export const useCreateItem = (): UseMutationResult<ItemDto, Error, ItemRequest> => {
  const invalidate = useInvalidateItems();
  return useMutation({ mutationFn: itemsApi.createItem, onSuccess: invalidate });
};

export const useUpdateItem = (): UseMutationResult<ItemDto, Error, { id: string; input: ItemRequest }> => {
  const invalidate = useInvalidateItems();
  return useMutation({ mutationFn: itemsApi.updateItem, onSuccess: invalidate });
};

export const useDeleteItem = (): UseMutationResult<void, Error, string> => {
  const invalidate = useInvalidateItems();
  // onSettled, not onSuccess: a 404 means the item is already gone (deleted in another tab), so refresh the list too.
  return useMutation({ mutationFn: itemsApi.deleteItem, onSettled: invalidate });
};
