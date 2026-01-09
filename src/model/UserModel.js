import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please use a valid email address"],
    },
    passwordHash: {
      type: String,
      minlength: 8,
      select: false,
      required: function () {
        return !this.googleId;
      },
    },
    profilePicUrl: { type: String, default: null, trim: true },
    googleId: { type: String, default: null, index: true },
    isVerified: { type: Boolean, default: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    accountType: {
      type: String,
      enum: ["local", "google", "both"],
      default: "local",
    },
    isBlocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// ===== Password hashing =====
userSchema.pre("save", async function (next) {
  if (!this.isModified("passwordHash")) return next();
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// ===== Password comparison =====
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (this.accountType === "google") return false;
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

const UserModel = mongoose.model("User", userSchema);
export default UserModel;
