import express from "express";
import {
  getConversations,
  getConversation,
  createConversation,
  renameConversation,
  deleteConversation,
  sendMessage,
} from "../controllers/chatController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// All chat routes require authentication
router.use(protect);

router.get("/conversations", getConversations);
router.post("/conversations", createConversation);
router.get("/conversations/:id", getConversation);
router.patch("/conversations/:id", renameConversation);
router.delete("/conversations/:id", deleteConversation);

router.post("/message", sendMessage);

export default router;
