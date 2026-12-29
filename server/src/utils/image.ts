import sharp from "sharp";
import { HttpError } from "./httpError.js";

export const MAX_IMAGE_EDGE = 1568; // long edge, px
export const MAX_IMAGE_PIXELS = 60_000_000; // room for 50 MP phone photos
const FORMATS = ["jpeg", "png", "webp"];

// Checks the real content (the declared mimetype is only the client's word), turns the photo
// upright, shrinks it and re-encodes it as JPEG, which also drops EXIF data such as location.
export const prepareImage = async (input: Buffer): Promise<Buffer> => {
  const unreadable = new HttpError(400, "That file could not be read as an image");
  // Header only, nothing is decoded here, so sharp's own pixel limit is off and ours answers with 413.
  const meta = await sharp(input, { limitInputPixels: false })
    .metadata()
    .catch(() => {
      throw unreadable;
    });
  if (!FORMATS.includes(meta.format)) throw new HttpError(415, "Use a JPEG, PNG or WebP image");
  if (meta.width * meta.height > MAX_IMAGE_PIXELS) {
    throw new HttpError(413, "Image must be 60 megapixels or smaller");
  }
  return sharp(input, { limitInputPixels: MAX_IMAGE_PIXELS })
    .rotate()
    .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 85 })
    .toBuffer()
    .catch(() => {
      throw unreadable;
    });
};
