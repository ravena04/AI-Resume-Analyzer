import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { deleteMyAnalysisController, getMyAnalysisController, listMyAnalysesController } from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/analyses", protect, listMyAnalysesController);
router.get("/analyses/:id", protect, getMyAnalysisController);
router.delete("/analyses/:id", protect, deleteMyAnalysisController);

export default router;
