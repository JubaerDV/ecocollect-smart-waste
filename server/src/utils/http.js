// Small helpers shared by all routes

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (msg, details) => new ApiError(400, msg, details);
export const notFound = (msg = "Resource not found") => new ApiError(404, msg);
export const forbidden = (msg = "You do not have permission to do this") => new ApiError(403, msg);
export const conflict = (msg) => new ApiError(409, msg);

/** Validate req data with a zod schema. Throws a 400 with field errors. */
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "_";
      if (!fields[key]) fields[key] = issue.message;
    }
    const first = Object.entries(fields)[0];
    throw badRequest(first ? `${first[0]}: ${first[1]}` : "Invalid data", fields);
  }
  return result.data;
}

/** Read page / limit from query string safely */
export function getPaging(query, defLimit = 10) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function paged(items, total, { page, limit }) {
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

/** Escape user text before putting it in a RegExp */
export const escapeRegex = (s = "") => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const isObjectId = (id) => /^[a-f\d]{24}$/i.test(String(id || ""));

/** money helper: round to 2 decimals */
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
