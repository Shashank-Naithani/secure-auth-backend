import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import errorMiddleware from "./middleware/errorMiddleware.js";
import envConfig from "./config/envConfig.js";
import passport from "passport";
import { configureGooglePassport } from "./config/passportGoogle.js";
import restrictIPMiddleware from "./utils/restrictIPMiddleware.js";

// Test Imports
import ApiResponse from "./utils/ApiResponse.js";
import ApiError from "./utils/ApiError.js";
import asyncHandler from "./utils/asyncHandler.js";
import { globalApiLimiter } from "./middleware/apiLimiterMiddleware.js";

//! Import Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

// Create Express App
const app = express();
app.set("trust proxy", 1); // Trust first proxy

// Set Middleware
app.use(helmet());
app.use(
  cors({
    // origin: envConfig.CLIENT_URL,
    origin: envConfig.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies
app.use(cookieParser());
app.use(globalApiLimiter); // Global API rate limiter
app.use(restrictIPMiddleware); // IP restriction middleware

//  Passport Configuration
configureGooglePassport();
app.use(passport.initialize());

// Testing Routes
app.use("/health-check", (req, res) => {
  res.status(200).json(
    new ApiResponse(200, "SERVER_RUNNING", "Server is running", {
      message: "Server is running",
    })
  );
});
app.use(
  "/error-check",
  asyncHandler((req, res, next) => {
    throw new ApiError(500, "TEST_SERVER_ERROR", "Nothing went wrong");
    // return next(new ApiError(500, "TEST_SERVER_ERROR", "Nothing went wrong")); --> Use this when no asyncHandler is used.
  })
);

//! Mount Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/admin", adminRoutes);

// Global Error Handler
app.use(errorMiddleware);

// Export App
export default app;
