import nodemailer from "nodemailer";
import envConfig from "../config/envConfig.js";

const sendEmail = async ({ to, subject, text, html }) => {
  try {
    // Create transporter
    const transporter = nodemailer.createTransport({
      host: envConfig.EMAIL_HOST,
      port: envConfig.EMAIL_PORT,
      secure: envConfig.EMAIL_SECURE === "true", // because env returns a string always
      auth: {
        user: envConfig.EMAIL_USER,
        pass: envConfig.EMAIL_PASS,
      },
    });

    // Define email options
    const mailOptions = {
      from: envConfig.EMAIL_FROM,
      to,
      subject,
      // Choose HTML if provided, else fallback to text
      text: text || "",
      html: html || "",
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);

    if (envConfig.NODE_ENV !== "production") {
      console.log(`Email sent: ${info.messageId}`);
    }
    return true;
  } catch (error) {
    if (envConfig.NODE_ENV !== "production") {
      console.error("Error sending email:", error.message);
    }
    return false;
  }
};

export default sendEmail;