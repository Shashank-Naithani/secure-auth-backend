import ApiError from "../utils/ApiError.js";
import envConfig from "../config/envConfig.js";

const errorMiddleware = (err, req, res, next) => {
  if (envConfig.NODE_ENV !== "production") {
    console.error("Error: ", err);
  }

  if (err instanceof ApiError) {  
    return res.status(err.statusCode).json({
      success: err.success,
      statusCode: err.statusCode,
      responseCode: err.responseCode,
      message: err.message,
      error: err.error, //also comment this in ApiError
    });
  }

  return res.status(500).json({
    success: false,
    statusCode: 500,
    responseCode: "INTERNAL_SERVER_ERROR",
    message: "Something went wrong",
  });
  // .json(new ApiError(500, "INTERNAL_SERVER_ERROR", "Something went wrong")); // issue in message
};

export default errorMiddleware;
