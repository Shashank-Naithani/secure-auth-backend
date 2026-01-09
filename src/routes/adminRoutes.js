import express from "express";
import {
  authMiddleware,
  roleMiddleware,
} from "../middleware/authMiddleware.js";
import {
  getAllUsers,
  toggleBlockUser,
} from "../controller/adminControllers.js";

const router = express.Router();

// 🔐 ADMIN ONLY
router.get("/users", authMiddleware, roleMiddleware("admin"), getAllUsers);
router.patch(
  "/users/:userId/block",
  authMiddleware,
  roleMiddleware("admin"),
  toggleBlockUser
);

export default router;
