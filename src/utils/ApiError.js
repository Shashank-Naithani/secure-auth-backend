export default class ApiError extends Error {
  constructor(statusCode, responseCode, message, error = [], stack = "") {
    super(message);
    this.success = false;
    this.statusCode = statusCode;
    this.responseCode = responseCode;
    this.error = error;

    // Only attach stack trace if one is provided
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
