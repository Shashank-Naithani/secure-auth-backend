import crypto from "node:crypto";
import OtpModel from "../model/OtpModel.js";
import sendEmail from "../service/emailSender.js";
import envConfig from "../config/envConfig.js";
import { log } from "node:console";

// Function to generate and hash OTP
export const hashOtp = (otp) => {
  return crypto.createHash("sha256").update(otp).digest("hex");
};
export const generateOTP = () => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  return otp;
};

// Function to send registration OTP
export const sendRegistrationOTP = async (email) => {
  try {
    // Delete existing OTPs
    await OtpModel.deleteMany({ email, purpose: "register" });

    // Generate OTP, hash and calculate expiry
    const otp = await generateOTP();

    // Save OTP
    const savedOtp = await OtpModel.create({
      email,
      otpHash: otp,
      purpose: "register",
    });
    if (!savedOtp) {
      return false;
    }

    // Prepare Email
    const subject = "SecureAuth - Registration OTP";
    const text = `Welcome to SecureAuth!

Your One-Time Password (OTP) for completing your registration is: ${otp}.
This OTP will expire in ${envConfig.OTP_EXPIRY} minutes.

If you did not initiate this registration, please ignore this email.`;

    const html = `
  <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <h2 style="color: #6C63FF; margin-bottom: 10px;">Welcome to SecureAuth 🎉</h2>
    <p>Hello <strong>New User</strong>,</p>
    <p>Thank you for choosing <strong>SecureAuth</strong>. To complete your registration and verify your email address, please use the One-Time Password (OTP) below:</p>
    <div style="font-size: 28px; font-weight: bold; color: #6C63FF; letter-spacing: 2px; margin: 20px 0;">
      ${otp}
    </div>
    <p>This OTP is valid for <strong>${envConfig.OTP_EXPIRY} minutes</strong>.</p>
    <p>If you did not request to create an account on SecureAuth, you can safely ignore this email — your account will not be activated without verification.</p>
    <hr style="border: none; border-top: 1px solid #ddd; margin: 25px 0;" />
    <p style="font-size: 14px; color: #555;">
      <strong>Why verification matters?</strong><br />
      Email verification helps us keep your account secure and ensure your email address belongs to you.
    </p>
    <p style="margin-top: 25px;">Best Regards,<br /><strong style="color: #6C63FF;">SecureAuth Team</strong></p>
  </div>
`;

    // Send email
    const emailSent = await sendEmail({ to: email, subject, text, html });
    if (!emailSent) {
      return false;
    }

    return true;
  } catch (error) {
    if (envConfig.NODE_ENV !== "production") {
      console.error("Error sending OTP:", error);
    }
    return false;
  }
};

export const sendForgotPasswordOTP = async (email) => {
  try {
    // Delete old OTPs (cleanup)
    await OtpModel.deleteMany({ email, purpose: "forgotPassword" });

    // Generate OTP, hash it, and prepare expiry
    const otp = await generateOTP();

    // Step 3️⃣ - Save OTP in DB
    const savedOtp = await OtpModel.create({
      email,
      otpHash: otp,
      purpose: "forgotPassword",
    });

    if (!savedOtp) return false;

    // Prepare Email
    const subject = "SecureAuth - Password Reset OTP";
    const text = `Your OTP to reset your password is ${otp}. It will expire in ${envConfig.OTP_EXPIRY} minutes. 
If you did not request a password reset, please ignore this email.`;

    const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2>Password Reset Request - <span style="color: #6C63FF;">SecureAuth</span></h2>
      <p>Hello <strong>User</strong>,</p>
      <p>Your One-Time Password (OTP) to reset your account password is:</p>
      <div style="font-size: 24px; font-weight: bold; color: #6C63FF; margin: 10px 0;">${otp}</div>
      <p>This OTP is valid for <strong>${envConfig.OTP_EXPIRY} minutes</strong>.</p>
      <p>If you didn’t request a password reset, please ignore this email.</p>
      <br>
      <p>Best Regards,<br><strong>SecureAuth Team</strong></p>
    </div>
  `;

    // Send Email
    const emailSent = await sendEmail({ to: email, subject, text, html });
    if (!emailSent) return false;

    return true;
  } catch (error) {
    if (envConfig.NODE_ENV !== "production") {
      console.error("Error sending Forgot Password OTP:", error);
    }
    return false;
  }
};

export const sendEmailVerificationOTP = async (
  email,
  purpose = "emailVerification"
) => {
  try {
    // Delete any existing OTP for same purpose
    await OtpModel.deleteMany({ email, purpose });

    // Generate OTP and hash it
    const otp = await generateOTP();

    // Save OTP entry in DB
    const savedOtp = await OtpModel.create({
      email,
      otpHash: otp,
      purpose,
    });

    if (!savedOtp) {
      return false;
    }

    // ===============================
    // 📨 Prepare Email Content
    // ===============================
    const subject = "SecureAuth - Email Verification OTP";

    const text = `Your One-Time Password (OTP) to verify your email address is: ${otp}.
This OTP is valid for ${envConfig.OTP_EXPIRY} minutes.

If you didn’t request this verification, please ignore this email.`;

    const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <h2 style="color: #6C63FF;">Verify Your Email Address 🔒</h2>
      <p>Hello <strong>User</strong>,</p>
      <p>We received a request to verify your email address for <strong>SecureAuth</strong>. 
      Please use the One-Time Password (OTP) below to complete verification:</p>

      <div style="font-size: 28px; font-weight: bold; color: #6C63FF; letter-spacing: 2px; margin: 20px 0;">
        ${otp}
      </div>

      <p>This OTP will expire in <strong>${envConfig.OTP_EXPIRY} minutes</strong>.</p>

      <p>If you did not request this verification, simply ignore this email and your email address will remain unchanged.</p>

      <hr style="border: none; border-top: 1px solid #ddd; margin: 25px 0;" />
      <p style="font-size: 14px; color: #555;">
        <strong>Security Tip:</strong> Never share your OTP with anyone, not even SecureAuth support.
      </p>
      <p style="margin-top: 25px;">Warm regards,<br /><strong style="color: #6C63FF;">SecureAuth Team</strong></p>
    </div>
    `;

    // ===============================
    // 📤 Send Email
    // ===============================
    const emailSent = await sendEmail({ to: email, subject, text, html });

    return emailSent ? true : false;
  } catch (error) {
    if (envConfig.NODE_ENV !== "production") {
      console.error("Error sending email verification OTP:", error);
    }
    return false;
  }
};
