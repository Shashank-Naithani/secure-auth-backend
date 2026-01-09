import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  getActiveSessions,
  logoutAllSessions,
  revokeSession,
} from "../controller/userControllers.js";

const router = express.Router();

// Session Management Routes
router.get("/sessions", authMiddleware, getActiveSessions);
router.post("/logout-all", authMiddleware, logoutAllSessions);
router.delete("/sessions/:sessionId", authMiddleware, revokeSession);

export default router;
