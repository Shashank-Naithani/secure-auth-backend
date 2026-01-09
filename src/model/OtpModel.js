import mongoose from "mongoose";
import crypto from "node:crypto";
import envConfig from "../config/envConfig.js";

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    otpHash: {
      type: String,
      required: true,
      select: false,
    },

    purpose: {
      type: String,
      enum: ["register", "forgotPassword", "emailVerification"],
      required: true,
    },

    createdAt: {
      type: Date,
      default: Date.now(),
      index: { expireAfterSeconds: Number(envConfig.OTP_EXPIRY) * 60 }, // TTL — auto-delete after expiry
    },
    // expiresAt: {
    //   type: Date,
    //   default: Date.now() + Number(envConfig.OTP_EXPIRY) * 60 * 1000,
    //   index: { expires: 0 }, // TTL — auto-delete after expiry
    // },
  },
  { timestamps: true }
);

// Hash the OTP before saving it to the database
otpSchema.pre("save", function (next) {
  if (this.isModified("otpHash")) {
    this.otpHash = crypto
      .createHash("sha256")
      .update(this.otpHash)
      .digest("hex");
  }
  next();
});

const OtpModel = mongoose.model("Otp", otpSchema);
export default OtpModel;
