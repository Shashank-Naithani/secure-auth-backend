import mongoose from "mongoose";
import crypto from "node:crypto";
import envConfig from "../config/envConfig.js";

const refreshTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    deviceInfo: {
      userAgent: { type: String, required: true },
      ip: { type: String, required: true },
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: {
        expireAfterSeconds:
          Number(envConfig.REFRESH_TOKEN_EXPIRES) * 24 * 60 * 60, // TTL to delete doc automatically
      },
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
    // use ttl in created at for best accuracy
    // expiresAt: {
    //   type: Date,
    //   default:
    //     Date.now() +
    //     Number(envConfig.REFRESH_TOKEN_EXPIRES) * 24 * 60 * 60 * 1000,
    //   required: true,
    //   index: { expires: 0 }, // TTL index: MongoDB deletes doc after expiry
    // },
  },
  {
    collection: "refreshTokens", // collection name in DB
  }
);

// Hash token before saving (optional but safer)
refreshTokenSchema.pre("save", function (next) {
  if (this.isModified("tokenHash")) {
    this.tokenHash = crypto
      .createHash("sha256")
      .update(this.tokenHash)
      .digest("hex");
  }
  next();
});

// Compare incoming token with stored (hashed)
refreshTokenSchema.statics.isValid = function (tokenPlain, tokenHashed) {
  const hashed = crypto.createHash("sha256").update(tokenPlain).digest("hex");
  return hashed === tokenHashed;
};

const RefreshTokenModel = mongoose.model("RefreshToken", refreshTokenSchema);
export default RefreshTokenModel;
