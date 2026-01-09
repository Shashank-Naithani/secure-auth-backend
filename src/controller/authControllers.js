import UserModel from "../model/UserModel.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import {
  hashOtp,
  sendEmailVerificationOTP,
  sendForgotPasswordOTP,
  sendRegistrationOTP,
} from "../utils/OtpUtils.js";
import asyncHandler from "../utils/asyncHandler.js";
import envConfig from "../config/envConfig.js";
import OtpModel from "../model/OtpModel.js";
import {
  generateTokenPairs,
  hashJwtToken,
  verifyRefreshToken,
} from "../utils/JwtUtils.js";
import enforceMaxSession from "../utils/enforceMaxSession.js";
import RefreshTokenModel from "../model/RefreshTokenModel.js";
import validateTrustedEmailDomain from "../utils/validateTrustedEmailDomain.js";
import passport from "passport";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";

// --------------------------
// Send OTP
// Method: POST
// Route: /api/auth/send-otp
// --------------------------
export const sendOtp = asyncHandler(async (req, res) => {
  const { email, purpose } = req.body;

  // Validate input
  if (!email || !purpose) {
    throw new ApiError(400, "INVALID_INPUT", "All fields are required.");
  }

  const user = await UserModel.findOne({ email });

  // Register OTP =============
  if (purpose === "register") {
    // Check if email already exists in DB
    if (user) {
      throw new ApiError(409, "EMAIL_ALREADY_EXISTS", "Email already exists.");
    }

    // Send registration OTP
    const otpSent = await sendRegistrationOTP(email);
    if (!otpSent) {
      throw new ApiError(500, "OTP_SEND_FAILED", "Failed to send OTP.");
    }

    return res.status(200).json(
      new ApiResponse(200, "OTP_SENT", "OTP sent successfully.", {
        email,
        expiresIn: `${envConfig.OTP_EXPIRY} minutes`,
      })
    );
  }

  // Forgot Password OTP =============
  if (purpose === "forgotPassword") {
    // Ensure user exists before sending OTP
    if (!user) {
      throw new ApiError(
        404,
        "USER_NOT_FOUND",
        "No account found with this email."
      );
    }

    // Send Forgot Password OTP
    const otpSent = await sendForgotPasswordOTP(email);
    if (!otpSent) {
      throw new ApiError(500, "OTP_SEND_FAILED", "Failed to send OTP.");
    }

    return res.status(200).json(
      new ApiResponse(
        200,
        "OTP_SENT",
        "Password reset OTP sent successfully.",
        {
          email,
          expiresIn: `${envConfig.OTP_EXPIRY} minutes`,
        }
      )
    );
  }

  // Email Verification OTP =============
  if (purpose === "emailVerification") {
    // Ensure user exists before verifying email
    if (!user) {
      throw new ApiError(
        404,
        "USER_NOT_FOUND",
        "No account found with this email."
      );
    }

    // Send generic email verification OTP
    const otpSent = await sendEmailVerificationOTP(email, "emailVerification");
    if (!otpSent) {
      throw new ApiError(500, "OTP_SEND_FAILED", "Failed to send OTP.");
    }

    return res.status(200).json(
      new ApiResponse(
        200,
        "OTP_SENT",
        "Email verification OTP sent successfully.",
        {
          email,
          expiresIn: `${envConfig.OTP_EXPIRY} minutes`,
        }
      )
    );
  }

  // Unsupported purpose
  throw new ApiError(400, "INVALID_PURPOSE", "Invalid OTP purpose provided.");
});

// --------------------------
// Register User
// Method: POST
// Route: /api/auth/register
// --------------------------
export const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, password, otp } = req.body;

  if (!fullName || !email || !password || !otp) {
    throw new ApiError(400, "INVALID_INPUT", "All fields are required.");
  }

  // Validate email for trusted domains
  await validateTrustedEmailDomain(email);

  // Check if OTP exists
  const otpExists = await OtpModel.findOne({
    email,
    purpose: "register",
  }).select("+otpHash");
  if (!otpExists) {
    throw new ApiError(400, "INVALID_OTP", "Expired or invalid OTP.");
  }

  // Verify OTP
  const otpHash = await hashOtp(otp);
  if (otpHash !== otpExists.otpHash) {
    throw new ApiError(400, "INVALID_OTP", "Expired or invalid OTP.");
  }

  // Delete OTP after verification
  await OtpModel.deleteMany({ email, purpose: "register" });

  // Check if email already exists in DB
  const user = await UserModel.findOne({ email });
  if (user) {
    throw new ApiError(409, "EMAIL_ALREADY_EXISTS", "Email already exists.");
  }

  // Upload profile picture (if provided)
  let profilePicUrl = null;
  if (req.file) {
    profilePicUrl = await uploadToCloudinary(req.file, "user_profiles");
  }

  // Create user
  const newUser = await UserModel.create({
    fullName,
    email,
    passwordHash: password,
    profilePicUrl,
    isVerified: true,
  });

  // Generate JWT token
  const jwtTokens = generateTokenPairs({
    id: newUser._id,
    role: newUser.role,
  });

  // Enforce max sessions
  const deviceInfo = {
    userAgent: req.get("user-agent") || "Unknown-Agent",
    ip: req.ip || req.headers["x-forwarded-for"] || "0.0.0.0",
  };
  await enforceMaxSession(newUser._id, jwtTokens.refreshToken, deviceInfo);

  // Set Cookies
  res.cookie("accessToken", jwtTokens.accessToken, {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
    maxAge: Number(envConfig.ACCESS_TOKEN_EXPIRES) * 60 * 1000, // minutes
  });
  res.cookie("refreshToken", jwtTokens.refreshToken, {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
    maxAge: Number(envConfig.REFRESH_TOKEN_EXPIRES) * 24 * 60 * 60 * 1000, // days
  });
  
  return res.status(201).json(
    new ApiResponse(201, "USER_REGISTERED", "User registered successfully.", {
      id: newUser._id,
      fullName: newUser.fullName,
      email: newUser.email,
      role: newUser.role,
      accountType: newUser.accountType,
      profilePicUrl: newUser.profilePicUrl,
      isVerified: newUser.isVerified,
      isBlocked: newUser.isBlocked,
      createdAt: newUser.createdAt,
    })
  );
});

// --------------------------
// Login User
// Method: POST
// Route: /api/auth/login
// --------------------------
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate input
  if (!email || !password) {
    throw new ApiError(400, "INVALID_INPUT", "All fields are required.");
  }

  // Find user
  const user = await UserModel.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new ApiError(
      404,
      "USER_NOT_FOUND",
      "User not found with this email."
    );
  }

  // //! Validate password (Without google login and set new password)
  // const isPasswordValid = await user.comparePassword(password);
  // if (!isPasswordValid) {
  //   throw new ApiError(
  //     401,
  //     "INVALID_CREDENTIALS",
  //     "Invalid email or password."
  //   );
  // }

  //! Validate password (With google compatibility)
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    if (user.accountType === "google") {
      throw new ApiError(
        401,
        "GOOGLE_ACCOUNT_ONLY",
        "This account uses Google Sign-In. Please setup a new password."
      );
    }

    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password."
    );
  }

  // Check verification
  if (!user.isVerified) {
    throw new ApiError(
      403,
      "EMAIL_NOT_VERIFIED",
      "Please verify your email first."
    );
  }

  // Check block status
  if (user.isBlocked) {
    throw new ApiError(403, "USER_BLOCKED", "Your account has been blocked.");
  }

  // Generate JWT tokens
  const jwtTokens = generateTokenPairs({
    id: user._id,
    role: user.role,
  });

  // Collect device info
  const deviceInfo = {
    userAgent: req.get("user-agent") || "Unknown-Agent",
    ip: req.ip || req.headers["x-forwarded-for"] || "0.0.0.0",
  };

  // Enforce session limits
  await enforceMaxSession(user._id, jwtTokens.refreshToken, deviceInfo);

  // Set cookies
  res.cookie("accessToken", jwtTokens.accessToken, {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
    maxAge: Number(envConfig.ACCESS_TOKEN_EXPIRES) * 60 * 1000, // minutes
  });
  res.cookie("refreshToken", jwtTokens.refreshToken, {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
    maxAge: Number(envConfig.REFRESH_TOKEN_EXPIRES) * 24 * 60 * 60 * 1000, // days
  });

  // Send success response
  return res.status(200).json(
    new ApiResponse(200, "LOGIN_SUCCESS", "User logged in successfully", {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      accountType: user.accountType,
      profilePicUrl: user.profilePicUrl,
      isVerified: user.isVerified,
      isBlocked: user.isBlocked,
      createdAt: user.createdAt,
    })
  );
});

// --------------------------
// Reset Password
// Method: POST
// Route: /api/auth/reset-password
// --------------------------
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  // Validate input
  if (!email || !otp || !newPassword) {
    throw new ApiError(400, "INVALID_INPUT", "All fields are required.");
  }

  // Find user
  const user = await UserModel.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "No user found with this email.");
  }

  // Check OTP existence
  const otpRecord = await OtpModel.findOne({
    email,
    purpose: "forgotPassword",
  }).select("+otpHash");
  if (!otpRecord) {
    throw new ApiError(400, "INVALID_OTP", "Expired or invalid OTP.");
  }

  // Verify OTP hash
  const otpHash = await hashOtp(otp); // hash input OTP (same as stored)
  if (otpHash !== otpRecord.otpHash) {
    throw new ApiError(400, "INVALID_OTP", "Invalid or expired OTP.");
  }

  // Delete OTP after successful verification
  await OtpModel.deleteMany({ email, purpose: "forgotPassword" });

  // Hash new password
  user.passwordHash = newPassword; // bcrypt hashing will run via pre-save hook
  await user.save();

  // Invalidate all refresh tokens for user (recommended for security)
  await RefreshTokenModel.deleteMany({ user: user._id });

  // Send success response
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "PASSWORD_RESET_SUCCESS",
        "Password reset successfully. Please login with your new password."
      )
    );
});

// --------------------------
// Change Password
// Method: POST
// Route: /api/auth/change-password
// Middleware: authMiddleware
// --------------------------
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Validate inputs
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "INVALID_INPUT", "All fields are required.");
  }

  // Get authenticated user
  const userId = req.user?._id;
  if (!userId) {
    throw new ApiError(401, "UNAUTHORIZED", "User not authenticated.");
  }

  // Fetch user with passwordHash
  const user = await UserModel.findById(userId).select("+passwordHash");
  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
  }

  // Check if user is blocked
  if (user.isBlocked) {
    throw new ApiError(403, "USER_BLOCKED", "Your account has been blocked.");
  }

  // Verify current password
  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Your current password is incorrect."
    );
  }

  // Update password
  user.passwordHash = newPassword;
  await user.save();

  // Revoke all existing refresh tokens
  await RefreshTokenModel.deleteMany({ user: user._id });

  //Clear cookies from client
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: "none",
  });
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: "none",
  });

  // Respond
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "PASSWORD_CHANGED",
        "Password changed successfully. Please login again."
      )
    );
});

// --------------------------
// Refresh Access Token
// Method: POST
// Route: /api/auth/refresh
// --------------------------
export const refreshAccessToken = asyncHandler(async (req, res) => {
  const refreshToken =
    req.cookies?.refreshToken ||
    (req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ") &&
      req.headers.authorization.split(" ")[1]);

  // Ensure refresh token exists
  if (!refreshToken) {
    throw new ApiError(
      401,
      "REFRESH_TOKEN_MISSING",
      "Refresh token not found. Please login again."
    );
  }

  // Verify refresh token signature
  const decoded = verifyRefreshToken(refreshToken);

  // Find user from decoded token
  const user = await UserModel.findById(decoded.id).select("-passwordHash");
  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
  }

  // Check if user is blocked
  if (user.isBlocked) {
    throw new ApiError(403, "USER_BLOCKED", "Your account has been blocked.");
  }

  // Generate new tokens
  const jwtTokens = generateTokenPairs({
    id: user._id,
    role: user.role,
  });

  // Rotate session (delete old token, insert new one)
  const deviceInfo = {
    userAgent: req.get("user-agent") || "Unknown-Agent",
    ip: req.ip || req.headers["x-forwarded-for"] || "0.0.0.0",
  };
  await enforceMaxSession(
    user._id,
    jwtTokens.refreshToken, // newRefreshToken
    deviceInfo,
    refreshToken // oldRefreshTokenPlain
  );

  // Set new cookies
  res.cookie("accessToken", jwtTokens.accessToken, {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
    maxAge: Number(envConfig.ACCESS_TOKEN_EXPIRES) * 60 * 1000, // minutes
  });
  res.cookie("refreshToken", jwtTokens.refreshToken, {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
    maxAge: Number(envConfig.REFRESH_TOKEN_EXPIRES) * 24 * 60 * 60 * 1000, // days
  });

  // Return new access token for optional header clients
  return res.status(200).json(
    new ApiResponse(200, "TOKENS_REFRESHED", "Access token refreshed.", {
      accessToken: jwtTokens.accessToken,
      expiresIn: Number(envConfig.ACCESS_TOKEN_EXPIRES) * 60, // in seconds
    })
  );
});

// --------------------------
// Get Current User
// Method: GET
// Route: /api/auth/current-user
// Middleware: authMiddleware
// --------------------------
export const getCurrentUser = asyncHandler(async (req, res) => {
  //User is already attached by authMiddleware
  const user = req.user;
  if (!user) {
    throw new ApiError(401, "UNAUTHORIZED", "User not authenticated.");
  }

  // Return user data directly
  return res.status(200).json(
    new ApiResponse(
      200,
      "CURRENT_USER_FETCHED",
      "User data retrieved successfully.",
      {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        accountType: user.accountType,
        profilePicUrl: user.profilePicUrl,
        isVerified: user.isVerified,
        isBlocked: user.isBlocked,
        createdAt: user.createdAt,
      }
    )
  );
});

// --------------------------
// Logout Current Session
// Method: POST
// Route: /api/auth/logout
// --------------------------
export const logoutUser = asyncHandler(async (req, res) => {
  const refreshToken =
    req.cookies?.refreshToken ||
    (req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ") &&
      req.headers.authorization.split(" ")[1]);

  // Ensure refresh token exists
  if (!refreshToken) {
    // Clear cookies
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

    return res
      .status(200)
      .json(
        new ApiResponse(200, "LOGOUT_SUCCESS", "User logged out successfully.")
      );

    // throw new ApiError(
    //   400,
    //   "REFRESH_TOKEN_MISSING",
    //   "No refresh token provided."
    // );
  }

  // Hash token for DB match
  const hashedToken = hashJwtToken(refreshToken);

  // Step 3️⃣ - Remove only this session
  await RefreshTokenModel.deleteOne({
    // user: req.user._id,
    tokenHash: hashedToken,
  });

  // Clear cookies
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

  // Respond
  return res
    .status(200)
    .json(
      new ApiResponse(200, "LOGOUT_SUCCESS", "User logged out successfully.")
    );
});

// !google ---------------------------------------------
// Helper to normalize Google profile
const normalizeGoogleProfile = (profile) => ({
  googleId: profile.id,
  email: profile.emails?.[0]?.value?.toLowerCase(),
  fullName: profile.displayName,
  profilePicUrl: profile.photos?.[0]?.value || null,
});

// --------------------------
// Google OAuth Callback
// Route: /api/auth/google/callback
// --------------------------
export const googleAuthCallback = async (req, res, next) => {
  passport.authenticate("google", { session: false }, async (err, profile) => {
    try {
      if (err)
        throw new ApiError(400, "GOOGLE_AUTH_FAILED", "Google login failed.");
      if (!profile)
        throw new ApiError(
          400,
          "NO_GOOGLE_PROFILE",
          "No Google profile returned."
        );

      const { googleId, email, fullName, profilePicUrl } =
        normalizeGoogleProfile(profile);

      if (!email)
        throw new ApiError(
          400,
          "GOOGLE_EMAIL_MISSING",
          "Google account has no public email."
        );

      let user = await UserModel.findOne({ email });

      // CASE 1️⃣ → New user: create Google account
      if (!user) {
        user = await UserModel.create({
          fullName,
          email,
          profilePicUrl,
          googleId,
          isVerified: true,
          accountType: "google",
        });
      }
      // CASE 2️⃣ → Local user signing in with Google → Link accounts
      else if (user.accountType === "local") {
        user.googleId = googleId;
        user.accountType = "both";
        user.isVerified = true;
        await user.save();
      }
      // CASE 3️⃣ → Existing Google user → normal login
      else if (user.googleId && user.googleId !== googleId) {
        throw new ApiError(
          409,
          "GOOGLE_ID_MISMATCH",
          "This Google account does not match our records."
        );
      }

      // Generate tokens
      const jwtTokens = generateTokenPairs({ id: user._id, role: user.role });

      // Save session
      const deviceInfo = {
        userAgent: req.get("user-agent") || "Google-OAuth-Agent",
        ip: req.ip || req.headers["x-forwarded-for"] || "0.0.0.0",
      };
      await enforceMaxSession(user._id, jwtTokens.refreshToken, deviceInfo);

      // Set cookies
      res.cookie("accessToken", jwtTokens.accessToken, {
        httpOnly: true,
        secure: envConfig.NODE_ENV === "production",
        sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
        maxAge: Number(envConfig.ACCESS_TOKEN_EXPIRES) * 60 * 1000,
      });
      res.cookie("refreshToken", jwtTokens.refreshToken, {
        httpOnly: true,
        secure: envConfig.NODE_ENV === "production",
        sameSite: envConfig.NODE_ENV === "production" ? "none" : "lax",
        maxAge: Number(envConfig.REFRESH_TOKEN_EXPIRES) * 24 * 60 * 60 * 1000,
      });

      // return res.redirect(`${envConfig.CLIENT_URL}/`);
      return res.redirect(`${envConfig.CLIENT_URL}/google-login-success`);
    } catch (error) {
      next(error);
    }
  })(req, res, next);
};
