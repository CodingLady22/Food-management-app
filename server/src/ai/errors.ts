import { HttpError } from "../utils/httpError.js";

// The only errors the AI layer lets out: friendly, typed, and free of provider detail.
export class AiError extends HttpError {
  constructor(status: 429 | 502 = 502) {
    super(status, status === 429 ? "The AI service is busy. Please try again later." : "AI extraction failed, please try again");
    this.name = "AiError";
  }
}
