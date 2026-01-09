import dotenv from "dotenv";
dotenv.config();

const requiredEnv = [
  // Server Config
  "PORT",
  "NODE_ENV",

  //  DB Config
  "MONGO_URI",

  // Client Config
  "CLIENT_URL",

  // API Limiter Config
  "GLOBAL_API_WINDOW",
  "GLOBAL_API_LIMIT",
  "SENSITIVE_API_WINDOW",
  "SENSITIVE_API_LIMIT",

  // NodeMailer Config
  "EMAIL_HOST",
  "EMAIL_PORT",
  "EMAIL_SECURE",
  "EMAIL_USER",
  "EMAIL_PASS",
  "EMAIL_FROM",

  // OTP Config
  "OTP_EXPIRY",

  //  JWT and Session Config
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "ACCESS_TOKEN_EXPIRES",
  "REFRESH_TOKEN_EXPIRES",
  "MAX_SESSIONS",

  // Google OAuth Config
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_CALLBACK_URL",

  // Cloudinary Config
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

const missing = requiredEnv.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(
    `Missing required environment variables: ${missing.join(", ")}`
  );
  process.exit(1);
}

// Export all configs from one place
const config = {
  // Server Config
  PORT: process.env.PORT,
  NODE_ENV: process.env.NODE_ENV,

  // DB Config
  MONGO_URI: process.env.MONGO_URI,

  // Client Config
  CLIENT_URL: process.env.CLIENT_URL,

  // API Limiter Config
  GLOBAL_API_WINDOW: process.env.GLOBAL_API_WINDOW,
  GLOBAL_API_LIMIT: process.env.GLOBAL_API_LIMIT,
  SENSITIVE_API_WINDOW: process.env.SENSITIVE_API_WINDOW,
  SENSITIVE_API_LIMIT: process.env.SENSITIVE_API_LIMIT,

  // NodeMailer Config
  EMAIL_HOST: process.env.EMAIL_HOST,
  EMAIL_PORT: process.env.EMAIL_PORT,
  EMAIL_SECURE: process.env.EMAIL_SECURE,
  EMAIL_USER: process.env.EMAIL_USER,
  EMAIL_PASS: process.env.EMAIL_PASS,
  EMAIL_FROM: process.env.EMAIL_FROM,

  // OTP Config
  OTP_EXPIRY: process.env.OTP_EXPIRY,

  //  JWT and Session Config
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  ACCESS_TOKEN_EXPIRES: process.env.ACCESS_TOKEN_EXPIRES,
  REFRESH_TOKEN_EXPIRES: process.env.REFRESH_TOKEN_EXPIRES,
  MAX_SESSIONS: process.env.MAX_SESSIONS,

  // Google OAuth Config
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,

  // Cloudinary Config
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
};

export default config;
