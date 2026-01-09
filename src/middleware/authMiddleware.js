import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import envConfig from "../config/envConfig.js";
import UserModel from "../model/UserModel.js";
import { verifyAccessToken, hashJwtToken } from "../utils/JwtUtils.js";
import RefreshTokenModel from "../model/RefreshTokenModel.js";

/**
 * Auth Middleware
 * ---------------------
 * Verifies access token from cookie or Authorization header.
 * Loads user, checks blocked status, and attaches req.user.
 */
// export const authMiddleware = async (req, res, next) => {
//   try {
//     let accessToken = null;
//     let refreshToken = null;

//     // Prefer token from cookies (your main flow)
//     if (req.cookies && (req.cookies.accessToken || req.cookies.refreshToken)) {
//       accessToken = req.cookies.accessToken;
//       refreshToken = req.cookies.refreshToken;
//     }
//     // Fallback: Authorization header (useful for API tools)
//     else if (
//       req.headers.authorization &&
//       req.headers.authorization.startsWith("Bearer ")
//     ) {
//       accessToken = req.headers.authorization.split(" ")[1];
//     }

//     // No token found
//     if (!accessToken && !refreshToken) {
//       throw new ApiError(
//         401,
//         "AUTHENTICATION_REQUIRED",
//         "Authentication required."
//       );
//     }

//     // Verify token
//     const decoded = await verifyAccessToken(accessToken);

//     // Load user
//     const user = await UserModel.findById(decoded.id).select("-passwordHash");
//     if (!user) {
//       throw new ApiError(404, "USER_NOT_FOUND", "User not found or removed.");
//     }

//     // Check if blocked
//     if (user.isBlocked) {
//       throw new ApiError(403, "USER_BLOCKED", "Your account has been blocked.");
//     }

//     // Attach user to request
//     req.user = user;

//     // Continue
//     next();
//   } catch (error) {
//     next(error);
//   }
// };

/**
 * Auth Middleware (Session-Aware)
 * --------------------------------
 * - Verifies access token cryptographically
 * - Ensures refresh token exists in DB (session still valid)
 * - Prevents access after logout-all / revoke
 */
export const authMiddleware = async (req, res, next) => {
  try {
    let accessToken = null;
    let refreshToken = null;

    // 1️⃣ Extract tokens (cookies preferred)
    if (req.cookies) {
      accessToken = req.cookies.accessToken;
      refreshToken = req.cookies.refreshToken;
    }

    // Fallback: Authorization header
    if (
      !accessToken &&
      req.headers.authorization?.startsWith("Bearer ")
    ) {
      accessToken = req.headers.authorization.split(" ")[1];
    }

    // 2️⃣ No tokens → unauthorized
    if (!accessToken || !refreshToken) {
      throw new ApiError(
        401,
        "AUTHENTICATION_REQUIRED",
        "Authentication required."
      );

      // why throw new not return next()? --> when using asyncHandler in routes that use this middleware (see app.js) the error is caught and handled there
    }

    // 3️⃣ Verify access token (signature + expiry)
    const decoded = verifyAccessToken(accessToken);

    // 4️⃣ Load user
    const user = await UserModel.findById(decoded.id).select("-passwordHash");
    if (!user) {
      throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
    }

    if (user.isBlocked) {
      throw new ApiError(403, "USER_BLOCKED", "User is blocked.");
    }

    // 5️⃣ SESSION VALIDATION (CRITICAL PART)
    const hashedRefreshToken = hashJwtToken(refreshToken);

    const activeSession = await RefreshTokenModel.findOne({
      user: user._id,
      tokenHash: hashedRefreshToken,
    });

    if (!activeSession) {
      throw new ApiError(
        401,
        "SESSION_REVOKED",
        "Your session has expired or was revoked. Please login again."
      );
    }

    // 6️⃣ Update lastUsedAt (optional but recommended)
    activeSession.lastUsedAt = new Date();
    await activeSession.save();

    // 7️⃣ Attach user & continue
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Role Middleware
 * ---------------------
 * Allows only specific roles to access certain routes.
 *
 * Usage:
 * router.get("/admin", authMiddleware, roleMiddleware("admin"), adminController);
 * router.post("/manage", authMiddleware, roleMiddleware("admin", "manager"), handler);
 */
export const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    // Ensure user is authenticated
    if (!req.user) {
      return next(
        new ApiError(401, "AUTHENTICATION_REQUIRED", "Authentication required.")
      );
    }

    // Ensure role is valid
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          "FORBIDDEN",
          "You do not have access to this resource."
        )
      );
    }

    next();
  };
};
