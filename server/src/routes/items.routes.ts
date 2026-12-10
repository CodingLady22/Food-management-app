import { Router } from "express";
import { bulkCreate, create, expiring, list, remove, update } from "../controllers/items.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validateBody } from "../middleware/validate.js";
import { bulkItemsSchema, createItemSchema, updateItemSchema } from "../schemas/items.schemas.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const itemsRoutes = Router();

itemsRoutes.use(requireAuth);

itemsRoutes.get("/", asyncHandler(list));
// Fixed paths before "/:id" so "expiring" and "bulk" are never read as an id.
itemsRoutes.get("/expiring", asyncHandler(expiring));
itemsRoutes.post("/bulk", validateBody(bulkItemsSchema), asyncHandler(bulkCreate));
itemsRoutes.post("/", validateBody(createItemSchema), asyncHandler(create));
itemsRoutes.put("/:id", validateBody(updateItemSchema), asyncHandler(update));
itemsRoutes.delete("/:id", asyncHandler(remove));
