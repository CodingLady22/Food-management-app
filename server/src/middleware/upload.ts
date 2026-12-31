import type { RequestHandler } from "express";
import multer from "multer";
import { HttpError } from "../utils/httpError.js";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Errors from the multipart parser caused by what the client sent, or by it going away.
const BAD_BODY = /^(Unexpected end of|Malformed|Multipart:|Request (aborted|closed|error))|aborted$/;

// Memory only: AI photos never touch disk or the database.
const single = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 0 },
  fileFilter: (_req, file, done): void => {
    if (MIME_TYPES.includes(file.mimetype)) done(null, true);
    else done(new HttpError(415, "Use a JPEG, PNG or WebP image"));
  },
}).single("image");

export const aiImageUpload: RequestHandler = (req, res, next): void => {
  single(req, res, (err: unknown) => {
    if (err instanceof HttpError) next(err);
    else if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      next(new HttpError(413, "Image must be 10 MB or smaller"));
    } else if (err instanceof multer.MulterError || (err instanceof Error && BAD_BODY.test(err.message))) {
      next(new HttpError(400, "Upload one image in the 'image' field"));
    } else if (err) next(err); // unexpected: the error handler logs it and answers 500
    else if (!req.file) next(new HttpError(400, "Upload one image in the 'image' field"));
    else next();
  });
};
