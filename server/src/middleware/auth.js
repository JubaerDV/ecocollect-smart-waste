import { createRemoteJWKSet, jwtVerify, errors as joseErrors } from "jose";
import env from "../config/env.js";
import { User } from "../models/index.js";
import { isObjectId } from "../utils/http.js";

/**
 * Better Auth (JWT plugin) publishes its public keys at  <CLIENT_URL>/api/auth/jwks.
 * jose downloads + caches the key set and picks the right key with the token's "kid".
 */
const JWKS = createRemoteJWKSet(new URL(`${env.clientUrl}/api/auth/jwks`), {
  cooldownDuration: 30_000,
  cacheMaxAge: 10 * 60_000,
});

/**
 * verifyToken
 *  1. reads  "Authorization: Bearer <token>"
 *  2. verifies signature (EdDSA key from JWKS), issuer, audience and expiry
 *  3. loads the user from the database — so role / active status is always fresh
 *     (a user can never change their role by editing the token)
 */
export async function verifyToken(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentication required", code: "NO_TOKEN" });
  }
  const token = header.slice(7).trim();

  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWKS, {
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
      clockTolerance: 5,
    }));
  } catch (err) {
    const expired = err instanceof joseErrors.JWTExpired;
    return res.status(401).json({
      message: expired ? "Session token expired" : "Invalid authentication token",
      code: expired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
    });
  }

  if (!isObjectId(payload.sub)) return res.status(401).json({ message: "Invalid token subject", code: "TOKEN_INVALID" });

  const user = await User.findById(payload.sub).lean();
  if (!user) return res.status(401).json({ message: "User no longer exists", code: "USER_NOT_FOUND" });
  if (user.isActive === false || user.banned === true) {
    return res.status(403).json({ message: "Your account has been deactivated", code: "ACCOUNT_DISABLED" });
  }

  req.user = {
    _id: user._id,
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    image: user.image || "",
    role: user.role || "customer",
  };
  next();
}

/** requireRole("admin")  /  requireRole("admin", "operator") */
export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: "Authentication required" });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied for your role", code: "FORBIDDEN_ROLE" });
    }
    next();
  };
