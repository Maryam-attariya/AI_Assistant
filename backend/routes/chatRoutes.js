import { Router } from "express";

import {
  sendMessage,
  getConversations,
  getConversation,
  renameConversation,
  deleteConversation
} from "../controllers/chatController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// All chat routes require login
router.use(protect);

router.get("/", getConversations);
router.get("/:id", getConversation);
router.post("/", sendMessage);
router.patch("/:id", renameConversation);
router.delete("/:id", deleteConversation);

export default router;
