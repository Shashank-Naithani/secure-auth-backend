import UserModel from "../model/UserModel.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// --------------------------
// GET ALL USERS (ADMIN)
// --------------------------
export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await UserModel.find().select("-passwordHash");

  return res
    .status(200)
    .json(
      new ApiResponse(200, "USERS_FETCHED", "Users fetched successfully", users)
    );
});

// --------------------------
// BLOCK / UNBLOCK USER
// --------------------------
export const toggleBlockUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await UserModel.findById(userId);
  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  }

  // Prevent admin from blocking another admin
  if (user.role === "admin") {
    throw new ApiError(
      403,
      "ADMIN_BLOCK_NOT_ALLOWED",
      "Admin users cannot be blocked"
    );
  }

  user.isBlocked = !user.isBlocked;
  await user.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      "USER_BLOCK_UPDATED",
      `User ${user.isBlocked ? "blocked" : "unblocked"} successfully`,
      {
        userId: user._id,
        isBlocked: user.isBlocked,
      }
    )
  );
});
