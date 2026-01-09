// --------------------------
// Utility: validateTrustedEmailDomain
// --------------------------
import ApiError from "./ApiError.js";

// List of trusted email domains (you can extend this anytime)
const TRUSTED_DOMAINS = [
  "itvaibhav.com",
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "protonmail.com",
  "icloud.com",
  "live.com",
  "aol.com",
  "zoho.com",
  "yandex.com",
];

/**
 * Validates whether an email belongs to a trusted domain.
 * Throws ApiError if domain is not allowed.
 *
 * @param {string} email - Email to validate
 */
const validateTrustedEmailDomain = (email) => {
  if (!email || typeof email !== "string") {
    throw new ApiError(
      400,
      "INVALID_EMAIL",
      "Email is required and must be a string."
    );
  }

  const domain = email.split("@")[1]?.toLowerCase();

  if (!domain) {
    throw new ApiError(400, "INVALID_EMAIL_FORMAT", "Invalid email format.");
  }

  // Check against trusted domain list
  const isTrusted = TRUSTED_DOMAINS.some((trusted) => domain === trusted);

  if (!isTrusted) {
    throw new ApiError(
      400,
      "UNTRUSTED_EMAIL_DOMAIN",
      `Email domain "${domain}" is not allowed. Please use a trusted provider like Gmail or Outlook.`
    );
  }

  return true; // validation passed
};

export default validateTrustedEmailDomain;
