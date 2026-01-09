import express from "express";
import {
  changePassword,
  getCurrentUser,
  loginUser,
  // loginUser,
  logoutUser,
  refreshAccessToken,
  registerUser,
  resetPassword,
  sendOtp,
} from "../controller/authControllers.js";
import { sensitiveApiLimiter } from "../middleware/apiLimiterMiddleware.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import passport from "passport";
import { googleAuthCallback } from "../controller/authControllers.js";
import upload from "../utils/multerConfig.js";

const router = express.Router();

// OTP Routes
router.post("/send-otp", sensitiveApiLimiter, sendOtp);

// Register Routes
router.post(
  "/register",
  sensitiveApiLimiter,
  upload.single("profilePicUrl"),
  registerUser
);

// Authentication Routes
router.post("/login", sensitiveApiLimiter, loginUser);
router.post("/reset-password", sensitiveApiLimiter, resetPassword);
router.post(
  "/change-password",
  sensitiveApiLimiter,
  authMiddleware,
  changePassword
);

// User Routes
router.post("/refresh", refreshAccessToken);
router.get("/current-user", authMiddleware, getCurrentUser);
router.post("/logout", logoutUser);

// Google OAuth Routes
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);
router.get("/google/callback", googleAuthCallback);

export default router;
