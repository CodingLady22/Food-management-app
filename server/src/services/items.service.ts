import { Types } from "mongoose";
import { ZodError } from "zod";
import { Item, type IItem, type ItemDocument } from "../models/Item.js";
import type { ItemInput } from "../schemas/items.schemas.js";
import type { ItemDto } from "../types/api.js";
import { dateRuleIssues, daysLeft, EXPIRING_SOON_DAYS, isExpiringSoon, startOfUtcDay, toIsoDay } from "../utils/dates.js";
import { HttpError } from "../utils/httpError.js";

const DAY_MS = 86_400_000;

// Every single-document lookup goes through this. A malformed id and someone else's item must
// look identical to the caller, so both end in the same 404. (Types.ObjectId.isValid is too
// loose: it accepts any 12-character string.)
export const parseObjectId = (id: string): Types.ObjectId | null =>
  /^[0-9a-f]{24}$/i.test(id) ? new Types.ObjectId(id) : null;

const notFound = (): HttpError => new HttpError(404, "Item not found");

type ItemFields = Pick<IItem, "name" | "quantity" | "unit" | "purchaseDate" | "expiry" | "source"> & {
  _id: Types.ObjectId;
};

export const toItemDto = (item: ItemFields, now: Date = new Date()): ItemDto => ({
  id: item._id.toString(),
  name: item.name,
  quantity: item.quantity,
  unit: item.unit,
  purchaseDate: item.purchaseDate ? toIsoDay(item.purchaseDate) : null,
  expiry: item.expiry ? toIsoDay(item.expiry) : null,
  daysLeft: daysLeft(item.expiry, now),
  source: item.source,
});

// Soonest expiry first, items with no expiry last, name as the tie-break.
const byExpiry = (a: ItemFields, b: ItemFields): number => {
  if (a.expiry && b.expiry) return a.expiry.getTime() - b.expiry.getTime() || a.name.localeCompare(b.name);
  if (a.expiry) return -1;
  if (b.expiry) return 1;
  return a.name.localeCompare(b.name);
};

export const listItems = async (userId: string): Promise<{ items: ItemDto[]; expiringSoonCount: number }> => {
  const now = new Date();
  const docs = await Item.find({ user: userId }).lean<ItemFields[]>();
  const items = docs.sort(byExpiry).map((doc) => toItemDto(doc, now));
  return { items, expiringSoonCount: items.filter((i) => isExpiringSoon(i.daysLeft)).length };
};

// 0 < daysLeft <= 7. Expiry is stored at UTC midnight, so `> today` is daysLeft >= 1.
export const listExpiringItems = async (userId: string): Promise<ItemDto[]> => {
  const now = new Date();
  const today = startOfUtcDay(now).getTime();
  const docs = await Item.find({
    user: userId,
    expiry: { $gt: new Date(today), $lte: new Date(today + EXPIRING_SOON_DAYS * DAY_MS) },
  })
    .sort({ expiry: 1, name: 1 })
    .lean<ItemFields[]>();
  return docs.map((doc) => toItemDto(doc, now));
};

// `user` and `source` come from the server (session / endpoint), never from the request body.
export const createItem = async (userId: string, input: ItemInput): Promise<ItemDto> => {
  const doc = await Item.create({ ...input, user: userId, source: "manual" });
  return toItemDto(doc);
};

// The bulk schema has already validated every row (all-or-nothing); this is a single insert.
export const createItemsBulk = async (userId: string, inputs: ItemInput[]): Promise<ItemDto[]> => {
  const now = new Date();
  const docs = await Item.insertMany(inputs.map((input) => ({ ...input, user: userId, source: "ai" })));
  return docs.map((doc) => toItemDto(doc, now));
};

const sameDay = (a: Date | null, b: Date | null): boolean => (a === null || b === null ? a === b : a.getTime() === b.getTime());

const applyUpdate = (doc: ItemDocument, input: ItemInput): void => {
  const now = new Date();
  const changed = {
    purchaseDate: !sameDay(doc.purchaseDate, input.purchaseDate),
    expiry: !sameDay(doc.expiry, input.expiry),
  };
  // Date rules apply only to dates that changed — an untouched past expiry sent back with the
  // form never blocks an edit, so expired items can be edited freely.
  const issues = dateRuleIssues(input, now, changed);
  if (issues.length > 0) {
    throw new ZodError(issues.map((i) => ({ code: "custom" as const, path: [i.path], message: i.message, input: undefined })));
  }
  doc.set({
    name: input.name,
    quantity: input.quantity,
    unit: input.unit,
    purchaseDate: input.purchaseDate,
    expiry: input.expiry,
  });
};

export const updateItem = async (userId: string, id: string, input: ItemInput): Promise<ItemDto> => {
  const _id = parseObjectId(id);
  if (!_id) throw notFound();
  const doc = await Item.findOne({ _id, user: userId });
  if (!doc) throw notFound();
  applyUpdate(doc, input);
  await doc.save();
  return toItemDto(doc);
};

export const deleteItem = async (userId: string, id: string): Promise<void> => {
  const _id = parseObjectId(id);
  if (!_id) throw notFound();
  const deleted = await Item.findOneAndDelete({ _id, user: userId });
  if (!deleted) throw notFound();
};
