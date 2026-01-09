import RefreshTokenModel from "../model/RefreshTokenModel.js";
import envConfig from "../config/envConfig.js";
import { hashJwtToken } from "./JwtUtils.js";
import ApiError from "./ApiError.js";

/**
 * Enforce session limits and manage refresh tokens for a user.
 *
 * Scenarios covered:
 * 1️⃣ Registration or first login → Create new session
 * 2️⃣ Normal login from a new device → Create session, enforce limit
 * 3️⃣ Refresh token rotation → Replace old refresh token entry with new one
 *
 * Behavior:
 * - If MAX_SESSIONS = 0 → Unlimited sessions allowed
 * - If MAX_SESSIONS > 0 → Keep only limited sessions, remove least recently used
 * - Always hash old refresh token before comparison (secure)
 */
const enforceMaxSession = async (
  userId,
  refreshTokenPlain,
  deviceInfo = {},
  oldRefreshTokenPlain = null
) => {
  try {
    const maxSessions = Number(envConfig.MAX_SESSIONS);

    // 🌀 ROTATION FLOW (Refresh token API)
    if (oldRefreshTokenPlain) {
      const hashedOld = hashJwtToken(oldRefreshTokenPlain);

      const existing = await RefreshTokenModel.findOne({
        user: userId,
        tokenHash: hashedOld,
      });

      if (!existing) {
        // Optional: handle token reuse detection (potential theft)
        if (envConfig.NODE_ENV !== "production") {
          console.warn("Old refresh token not found — possible reuse attempt");
        }
        //! You can choose to revoke all sessions here --> (this is optional)
        // 🧹 Revoke all existing refresh tokens for this user
        await RefreshTokenModel.deleteMany({ user: userId });
        // 🔒 Stop further processing
        throw new ApiError(
          401,
          "SUSPICIOUS_TOKEN",
          "Suspicious token detected. All sessions revoked."
        );
      } else {
        // Replace existing old token with new one
        await RefreshTokenModel.deleteOne({ _id: existing._id });
      }

      // Insert new rotated refresh token
      await RefreshTokenModel.create({
        user: userId,
        tokenHash: refreshTokenPlain,
        deviceInfo,
      });

      return {
        success: true,
        status: "rotated",
        message: "Old refresh token replaced successfully",
      };
    }

    // 🌀 NORMAL LOGIN / REGISTRATION FLOW
    // First, if MAX_SESSIONS = 0 → unlimited devices
    if (maxSessions === 0) {
      await RefreshTokenModel.create({
        user: userId,
        tokenHash: refreshTokenPlain,
        deviceInfo,
      });
      return {
        success: true,
        status: "new",
        message: "Session created (unlimited mode)",
      };
    }

    // Check if a session for same device already exists
    const existingDeviceSession = await RefreshTokenModel.findOne({
      user: userId,
      "deviceInfo.userAgent": deviceInfo.userAgent,
      "deviceInfo.ip": deviceInfo.ip,
    });

    if (existingDeviceSession) {
      // If session already exists for this device → update token + lastUsed
      existingDeviceSession.tokenHash = refreshTokenPlain;
      existingDeviceSession.lastUsedAt = new Date();
      await existingDeviceSession.save();
      return {
        success: true,
        status: "updated",
        message: "Existing device session updated with new refresh token",
      };
    }

    // Count total sessions
    const sessionCount = await RefreshTokenModel.countDocuments({
      user: userId,
    });

    if (sessionCount >= maxSessions) {
      // Delete least recently used (LRU) session
      const oldestSession = await RefreshTokenModel.findOne({ user: userId })
        .sort({ lastUsedAt: 1 }) // least recently used first
        .select("_id"); // select only _id

      if (oldestSession) {
        await RefreshTokenModel.deleteOne({ _id: oldestSession._id });
      }
    }

    // Create new session
    await RefreshTokenModel.create({
      user: userId,
      tokenHash: refreshTokenPlain,
      deviceInfo,
    });

    return {
      status: "new",
      message: "New session created successfully",
    };
  } catch (error) {
    if (envConfig.NODE_ENV !== "production") {
      console.error("EnforceSession error:", error);
    }
    throw error;
  }
};

export default enforceMaxSession;
