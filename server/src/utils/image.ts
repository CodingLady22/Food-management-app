import sharp from "sharp";
import { HttpError } from "./httpError.js";

export const MAX_IMAGE_EDGE = 1568; // long edge, px
const FORMATS = ["jpeg", "png", "webp"];

// Checks the real content (the declared mimetype is only the client's word), turns the photo
// upright, shrinks it and re-encodes it as JPEG, which also drops EXIF data such as location.
export const prepareImage = async (input: Buffer): Promise<Buffer> => {
  const unreadable = new HttpError(400, "That file could not be read as an image");
  const meta = await sharp(input)
    .metadata()
    .catch(() => {
      throw unreadable;
    });
  if (!FORMATS.includes(meta.format)) throw new HttpError(415, "Use a JPEG, PNG or WebP image");
  return sharp(input)
    .rotate()
    .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 85 })
    .toBuffer()
    .catch(() => {
      throw unreadable;
    });
};
