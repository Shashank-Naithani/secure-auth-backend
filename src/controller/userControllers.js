import RefreshTokenModel from "../model/RefreshTokenModel.js";
import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { hashJwtToken } from "../utils/JwtUtils.js";
import envConfig from "../config/envConfig.js";

// --------------------------
// Get Active Sessions
// Method: GET
// Route: /api/user/sessions
// Middleware: authMiddleware
// --------------------------
// export const getActiveSessions = asyncHandler(async (req, res) => {
//   const userId = req.user?._id;

//   if (!userId) {
//     throw new ApiError(401, "UNAUTHORIZED", "User not authenticated.");
//   }

//   // Fetch all refresh tokens (active sessions)
//   const sessions = await RefreshTokenModel.find({ user: userId })
//     .sort({ lastUsedAt: -1 }) // Most recently used first
//     .select("deviceInfo createdAt lastUsedAt");

//   // Return formatted response
//   return res.status(200).json(
//     new ApiResponse(
//       200,
//       "ACTIVE_SESSIONS_FETCHED",
//       "Active sessions retrieved successfully.",
//       {
//         totalSessions: sessions.length,
//         sessions: sessions.map((session) => ({
//           id: session._id,
//           device: session.deviceInfo.userAgent,
//           ip: session.deviceInfo.ip,
//           createdAt: session.createdAt,
//           lastUsedAt: session.lastUsedAt,
//         })),
//       }
//     )
//   );
// });

// --------------------------
// Get Active Sessions (with currentSession detection)
// Method: GET
// Route: /api/user/sessions
// Middleware: authMiddleware
// --------------------------
export const getActiveSessions = asyncHandler(async (req, res) => {
  const userId = req.user?._id;

  if (!userId) {
    throw new ApiError(401, "UNAUTHORIZED", "User not authenticated.");
  }

  // Step 1️⃣ - Get refresh token from cookies (HTTP-only)
  const refreshToken =
    req.cookies?.refreshToken ||
    (req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ") &&
      req.headers.authorization.split(" ")[1]);

  // Step 2️⃣ - Fetch all sessions for this user
  const sessions = await RefreshTokenModel.find({ user: userId })
    .sort({ lastUsedAt: -1 })
    .select("deviceInfo createdAt lastUsedAt tokenHash");

  // Step 3️⃣ - Prepare session data
  let currentSession = null;
  let otherSessions = [];

  if (refreshToken) {
    const hashedRefreshToken = await hashJwtToken(refreshToken);

    sessions.forEach((session) => {
      const sessionData = {
        id: session._id,
        device: session.deviceInfo.userAgent,
        ip: session.deviceInfo.ip,
        createdAt: session.createdAt,
        lastUsedAt: session.lastUsedAt,
      };

      if (session.tokenHash === hashedRefreshToken) {
        currentSession = sessionData;
      } else {
        otherSessions.push(sessionData);
      }
    });
  } else {
    // No refresh token found → treat all as "other sessions"
    otherSessions = sessions.map((session) => ({
      id: session._id,
      device: session.deviceInfo.userAgent,
      ip: session.deviceInfo.ip,
      createdAt: session.createdAt,
      lastUsedAt: session.lastUsedAt,
    }));
  }

  // Step 4️⃣ - Return structured response
  return res.status(200).json(
    new ApiResponse(
      200,
      "ACTIVE_SESSIONS_FETCHED",
      "Active sessions retrieved successfully.",
      {
        totalSessions: sessions.length,
        currentSession,
        otherSessions,
      }
    )
  );
});

// --------------------------
// Logout All Sessions
// Method: POST
// Route: /api/auth/logout-all
// Middleware: authMiddleware
// --------------------------
export const logoutAllSessions = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  if (!userId) {
    throw new ApiError(401, "UNAUTHORIZED", "User not authenticated.");
  }

  // Step 1️⃣ - Delete all refresh tokens for this user
  await RefreshTokenModel.deleteMany({ user: userId });

  // Step 2️⃣ - Clear cookies
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
  });
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
  });

  // Step 3️⃣ - Respond
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "ALL_SESSIONS_REVOKED",
        "All sessions have been revoked successfully."
      )
    );
});

// --------------------------
// Revoke Specific Session
// Method: DELETE
// Route: /api/user/sessions/:sessionId
// Middleware: authMiddleware
// --------------------------
export const revokeSession = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const { sessionId } = req.params;

  // Basic validation
  if (!sessionId) {
    throw new ApiError(400, "INVALID_SESSION_ID", "Session ID is required.");
  }

  // Find the session
  const session = await RefreshTokenModel.findOne({
    _id: sessionId,
    user: userId,
  });
  if (!session) {
    throw new ApiError(
      404,
      "SESSION_NOT_FOUND",
      "Session not found or already revoked."
    );
  }

  // Delete the session
  await RefreshTokenModel.deleteOne({ _id: sessionId });

  // Return success response
  return res.status(200).json(
    new ApiResponse(200, "SESSION_REVOKED", "Session revoked successfully.", {
      revokedSessionId: sessionId,
      device: session.deviceInfo.userAgent,
      ip: session.deviceInfo.ip,
      lastUsedAt: session.lastUsedAt,
    })
  );
});
