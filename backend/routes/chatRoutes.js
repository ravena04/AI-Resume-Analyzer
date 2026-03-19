import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { askChatController, getChatHistoryController } from "../controllers/chatController.js";

const router = express.Router();

router.get("/analysis/:id", protect, getChatHistoryController);
router.post("/analysis/:id", protect, askChatController);

export default router;

