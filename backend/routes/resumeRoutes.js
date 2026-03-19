import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import { analyzeResumeController } from "../controllers/resumeController.js";
import {
  acceptRewriteController,
  downloadAtsTemplateDocxController,
  exportAnalysisDocxController,
  exportAnalysisPdfController,
  generateImpactBulletsController,
  generateInterviewPackController,
  generateRewriteController
} from "../controllers/proToolsController.js";

const router = express.Router();

router.post("/analyze", protect, upload.single("resume"), analyzeResumeController);
router.post("/analyses/:id/rewrite", protect, generateRewriteController);
router.post("/analyses/:id/rewrite/accept", protect, acceptRewriteController);
router.post("/analyses/:id/interview-pack", protect, generateInterviewPackController);
router.post("/analyses/:id/impact", protect, generateImpactBulletsController);
router.get("/analyses/:id/export.docx", protect, exportAnalysisDocxController);
router.get("/analyses/:id/export.pdf", protect, exportAnalysisPdfController);
router.get("/templates/:name.docx", protect, downloadAtsTemplateDocxController);

export default router;
