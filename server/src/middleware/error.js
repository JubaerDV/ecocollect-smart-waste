import { ApiError } from "../utils/http.js";

export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message, errors: err.details });
  }
  if (err?.name === "MulterError") {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "Image is too large (max 2 MB)" : err.message;
    return res.status(400).json({ message: msg });
  }
  if (err?.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  if (err?.name === "ValidationError") return res.status(400).json({ message: err.message });
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    return res.status(409).json({ message: `This ${field} already exists` });
  }
  if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });

  console.error("💥", err);
  res.status(500).json({ message: "Something went wrong on the server" });
}
