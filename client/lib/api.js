"use client";
/**
 * Fetch wrapper for the Express API.
 * Gets a short-lived JWT from Better Auth (/api/auth/token) and sends it as
 *   Authorization: Bearer <token>
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

let cached = { token: null, exp: 0 };
let inflight = null;

function decodeExp(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return (payload.exp || 0) * 1000;
  } catch {
    return 0;
  }
}

export async function getToken(force = false) {
  if (!force && cached.token && cached.exp - Date.now() > 60_000) return cached.token;
  if (inflight) return inflight;
  inflight = fetch("/api/auth/token", { credentials: "include", cache: "no-store" })
    .then(async (r) => {
      if (!r.ok) return null;
      const data = await r.json();
      cached = { token: data.token, exp: decodeExp(data.token) };
      return data.token;
    })
    .catch(() => null)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function clearToken() {
  cached = { token: null, exp: 0 };
}

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/**
 * api("/api/customer/requests", { method: "POST", body: {...} })
 * options.auth=false for public endpoints
 */
export async function api(path, { method = "GET", body, auth = true, query, formData } = {}, retry = true) {
  const url = new URL(API_URL + path);
  if (query) Object.entries(query).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && url.searchParams.set(k, v));

  const headers = {};
  if (auth) {
    const token = await getToken();
    if (!token) throw new ApiError(401, "Please login to continue");
    headers.Authorization = `Bearer ${token}`;
  }
  if (body && !formData) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(url, { method, headers, body: formData || (body ? JSON.stringify(body) : undefined), cache: "no-store" });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }

  // token expired between check and request → refresh once
  if (res.status === 401 && auth && retry) {
    clearToken();
    await getToken(true);
    return api(path, { method, body, auth, query, formData }, false);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message || "Request failed", data);
  return data;
}

/** upload one image → returns url */
export async function uploadImage(file, folder = "misc") {
  if (!file) return "";
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new ApiError(400, "Only JPG, PNG, WEBP or GIF images are allowed");
  }
  if (file.size > 2 * 1024 * 1024) throw new ApiError(400, "Image must be smaller than 2 MB");
  const fd = new FormData();
  fd.append("folder", folder);
  fd.append("image", file);
  const data = await api("/api/upload", { method: "POST", formData: fd });
  return data.url;
}
