export default class ApiResponse {
  constructor(statusCode, responseCode, message, data = null) {
    this.success = true;
    this.statusCode = statusCode;
    this.responseCode = responseCode;
    this.message = message;
    if (data) this.data = data;
  }
}
