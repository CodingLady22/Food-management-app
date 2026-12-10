import type { Request, Response } from "express";
import type { BulkItemsInput, ItemInput } from "../schemas/items.schemas.js";
import {
  createItem,
  createItemsBulk,
  deleteItem,
  listExpiringItems,
  listItems,
  updateItem,
} from "../services/items.service.js";
import { HttpError } from "../utils/httpError.js";

// requireAuth runs before every handler here, so req.user is set; the check keeps the types honest.
const userIdOf = (req: Request): string => {
  if (!req.user) throw new HttpError(401, "Not authenticated");
  return req.user.id;
};

// Missing id can't happen on /:id routes; "" falls through to the same 404 as any malformed id.
const idOf = (req: Request): string => req.params["id"] ?? "";

// Safe casts below: validateBody(...) runs before these handlers and replaced req.body with parsed data.
export const list = async (req: Request, res: Response): Promise<void> => {
  res.json(await listItems(userIdOf(req)));
};

export const expiring = async (req: Request, res: Response): Promise<void> => {
  res.json({ items: await listExpiringItems(userIdOf(req)) });
};

export const create = async (req: Request, res: Response): Promise<void> => {
  res.status(201).json({ item: await createItem(userIdOf(req), req.body as ItemInput) });
};

export const bulkCreate = async (req: Request, res: Response): Promise<void> => {
  const { items } = req.body as BulkItemsInput;
  res.status(201).json({ items: await createItemsBulk(userIdOf(req), items) });
};

export const update = async (req: Request, res: Response): Promise<void> => {
  res.json({ item: await updateItem(userIdOf(req), idOf(req), req.body as ItemInput) });
};

export const remove = async (req: Request, res: Response): Promise<void> => {
  await deleteItem(userIdOf(req), idOf(req));
  res.json({ ok: true });
};
