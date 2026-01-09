import jwt from "jsonwebtoken";
import envConfig from "../config/envConfig.js";
import ApiError from "../utils/ApiError.js";
import crypto from "node:crypto";

// Function to generate access token
export const generateAccessToken = (payload) => {
  return jwt.sign(payload, envConfig.JWT_ACCESS_SECRET, {
    expiresIn: envConfig.ACCESS_TOKEN_EXPIRES + "m", // in minutes
  });
};

// Function to generate refresh token
export const generateRefreshToken = (payload) => {
  return jwt.sign(payload, envConfig.JWT_REFRESH_SECRET, {
    expiresIn: envConfig.REFRESH_TOKEN_EXPIRES + "d", // in days
  });
};

// Function to verify access token
export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, envConfig.JWT_ACCESS_SECRET);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "ACCESS_TOKEN_EXPIRED", "Access token expired");
    } else if (error.name === "JsonWebTokenError") {
      throw new ApiError(401, "ACCESS_TOKEN_INVALID", "Invalid access token");
    } else {
      throw new ApiError(401, "ACCESS_TOKEN_ERROR", "Access token error");
    }
  }
};

// Function to verify refresh token
export const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, envConfig.JWT_REFRESH_SECRET);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "REFRESH_TOKEN_EXPIRED", "Refresh token expired");
    } else if (error.name === "JsonWebTokenError") {
      throw new ApiError(401, "REFRESH_TOKEN_INVALID", "Invalid refresh token");
    } else {
      throw new ApiError(401, "REFRESH_TOKEN_ERROR", "Refresh token error");
    }
  }
};

// Function to generate token pairs
export const generateTokenPairs = (payload) => {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  return { accessToken, refreshToken };
};

// Function to hash token
export const hashJwtToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// Function to verify hashed token
export const verifyHashedJwtToken = (token, tokenHash) => {
  const hashed = hashJwtToken(token);
  return hashed === tokenHash;
};
