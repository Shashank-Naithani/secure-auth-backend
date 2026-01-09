// src/utils/cloudinaryUpload.js
import { v2 as cloudinary } from "cloudinary";
import envConfig from "../config/envConfig.js";
import ApiError from "./ApiError.js";

// Cloudinary config
cloudinary.config({
  cloud_name: envConfig.CLOUDINARY_CLOUD_NAME,
  api_key: envConfig.CLOUDINARY_API_KEY,
  api_secret: envConfig.CLOUDINARY_API_SECRET,
});

// Upload function
export const uploadToCloudinary = async (fileBuffer, folder = "SecureAuth") => {
  try {
    const base64File = `data:${
      fileBuffer.mimetype
    };base64,${fileBuffer.buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(base64File, {
      folder,
      resource_type: "image",
    });

    return result.secure_url;
  } catch (error) {
    throw new ApiError(500, "CLOUDINARY_UPLOAD_FAILED", error.message);
  }
};
