import rateLimit from "express-rate-limit";
import envConfig from "../config/envConfig.js";

// Global limiter — all routes
export const globalApiLimiter = rateLimit({
  windowMs: Number(envConfig.GLOBAL_API_WINDOW) * 60 * 60 * 1000,
  max: Number(envConfig.GLOBAL_API_LIMIT),
  message: {
    success: false,
    statusCode: 429,
    responseCode: "TOO_MANY_REQUESTS",
    message: "Too many requests from this IP. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Sensitive limiter — login attempts, OTP requests, etc.
export const sensitiveApiLimiter = rateLimit({
  windowMs: Number(envConfig.SENSITIVE_API_WINDOW) * 60 * 1000,
  max: Number(envConfig.SENSITIVE_API_LIMIT),
  message: {
    success: false,
    statusCode: 429,
    responseCode: "TOO_MANY_ATTEMPTS",
    message: "Too many attempts. Please wait 10 minutes before retrying.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
