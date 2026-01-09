// src/utils/ipRestriction.js
import ApiError from "./ApiError.js";
import fastGeoIP from "fast-geoip";

/**
 * Restrict access based on IP address and optional country code.
 * Supports:
 * - IP prefix blocking (e.g., "192." blocks 192.*)
 * - Country-based restriction (allow-list or block-list)
 * Uses fast-geoip (async lookup with local MaxMind DB)
 */

// 🚫 Blocked IP prefixes (customize as needed)
const BLOCKED_IPS = [
  // "192.",
  // "10.0.",
  // "172.16."
  //   "::1", // localhost IPv6 block
];

// 🌍 Blocked countries (ISO Alpha-2)
const BLOCKED_COUNTRIES = ["RU", "CN", "KP", "IR", "SY", "PK"];

// ✅ Allowed countries — if non-empty, acts as allow-list, if empty it allows all except blocked
const ALLOW_ONLY_COUNTRIES = ["IN", "US"]; // Example: allow India + USA

/**
 * Helper — check if IP starts with any blocked prefix
 */
const isIPBlocked = (ip) => {
  if (!ip) return false;
  if (ip.startsWith("::ffff:")) ip = ip.replace("::ffff:", "");
  return BLOCKED_IPS.some((prefix) => ip.startsWith(prefix));
};

/**
 * Middleware — Restrict IPs or Countries (safe + production version)
 */
const restrictIPMiddleware = async (req, res, next) => {
  try {
    // 1️⃣ Extract IP
    let clientIP =
      req.ip ||
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.connection.remoteAddress ||
      "";

    if (clientIP.startsWith("::ffff:")) {
      clientIP = clientIP.replace("::ffff:", ""); // IPv6 to IPv4 conversion
    }

    // 2️⃣ IP prefix restriction
    if (isIPBlocked(clientIP)) {
      return next(
        new ApiError(
          403,
          "IP_BLOCKED",
          `Access denied from restricted IP: ${clientIP}`
        )
      );
    }

    // 3️⃣ Country lookup (safe async call)
    const geo = await fastGeoIP.lookup(clientIP);
    const countryCode = geo?.countryCode || null;

    // 4️⃣ Allow-list mode
    if (ALLOW_ONLY_COUNTRIES && ALLOW_ONLY_COUNTRIES.length > 0) {
      if (countryCode && !ALLOW_ONLY_COUNTRIES.includes(countryCode)) {
        return next(
          new ApiError(
            403,
            "COUNTRY_BLOCKED",
            `Access from your country (${countryCode}) is restricted.`
          )
        );
      }
    }
    // 5️⃣ Block-list mode
    else if (countryCode && BLOCKED_COUNTRIES.includes(countryCode)) {
      return next(
        new ApiError(
          403,
          "COUNTRY_BLOCKED",
          `Access from your country (${countryCode}) is restricted.`
        )
      );
    }

    // ✅ Passed all checks → continue request
    return next();
  } catch (error) {
    console.error("🌍 IP Restriction Error:", error);
    return next(
      new ApiError(
        500,
        "IP_CHECK_FAILED",
        "Unable to verify IP or determine country."
      )
    );
  }
};

export default restrictIPMiddleware;
