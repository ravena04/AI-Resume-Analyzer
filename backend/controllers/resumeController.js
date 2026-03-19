import ResumeAnalysis from "../models/ResumeAnalysis.js";
import { extractTextFromPDF } from "../utils/pdfParser.js";
import { extractTextFromDOCX } from "../utils/docxParser.js";
import { analyzeResume } from "../services/aiService.js";
import mongoose from "mongoose";
import {
  computeAtsFromBreakdown,
  computeBreakdown,
  computeKeywordPlacement,
  computeMissingKeywords,
  computeSuggestions
} from "../utils/analysisUtils.js";

export const analyzeResumeController = async (req, res) => {
  try {

    const jobDescription = req.body.jobDescription;
    if (!jobDescription || !String(jobDescription).trim()) {
      return res.status(400).json({ error: "Job description is required" });
    }

    if (!req.file?.buffer) {
      return res.status(400).json({ error: "Resume PDF file is required" });
    }

    const fileBuffer = req.file.buffer;
    const mime = (req.file?.mimetype || "").toLowerCase();
    const originalName = (req.file?.originalname || "").toLowerCase();

    let resumeText = "";
    try {
      const isDocx =
        mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        originalName.endsWith(".docx");
      resumeText = isDocx ? await extractTextFromDOCX(fileBuffer) : await extractTextFromPDF(fileBuffer);
    } catch {
      return res.status(400).json({ error: "Invalid resume file. Please upload a valid PDF or DOCX resume." });
    }

    let aiResult = { raw: "", parsed: null };
    try {
      aiResult = await analyzeResume(resumeText, jobDescription);
    } catch (error) {
      // Don't fail the whole request if AI provider is down / key is invalid
      aiResult = {
        raw: "",
        parsed: null,
        error: error?.response?.data?.error || error?.message || "AI analysis failed"
      };
    }

    const fallbackBreakdown = computeBreakdown(resumeText, jobDescription);

    const parsed = aiResult?.parsed && typeof aiResult.parsed === "object" ? aiResult.parsed : {};
    const breakdown =
      parsed.breakdown && typeof parsed.breakdown === "object"
        ? {
            keywordMatch: Number(parsed.breakdown.keywordMatch ?? fallbackBreakdown.keywordMatch),
            formatting: Number(parsed.breakdown.formatting ?? fallbackBreakdown.formatting),
            impactBullets: Number(parsed.breakdown.impactBullets ?? fallbackBreakdown.impactBullets),
            skillsMatch: Number(parsed.breakdown.skillsMatch ?? fallbackBreakdown.skillsMatch)
          }
        : fallbackBreakdown;

    const atsScore = Number.isFinite(Number(parsed.atsScore))
      ? Number(parsed.atsScore)
      : computeAtsFromBreakdown(breakdown);

    const missingKeywords = Array.isArray(parsed.missingKeywords) && parsed.missingKeywords.length
      ? parsed.missingKeywords
      : computeMissingKeywords(resumeText, jobDescription);
    const suggestions = Array.isArray(parsed.suggestions) && parsed.suggestions.length
      ? parsed.suggestions
      : computeSuggestions(breakdown);
    const keywordPlacement =
      parsed.keywordPlacement && Array.isArray(parsed.keywordPlacement) && parsed.keywordPlacement.length
        ? parsed.keywordPlacement
        : computeKeywordPlacement(missingKeywords);

    const userId = req.user?.id;
    const user = mongoose.Types.ObjectId.isValid(userId) ? userId : undefined;

    const analysisPayload = {
      ...(user ? { user } : {}),
      resumeText,
      activeResumeText: resumeText,
      jobDescription,
      atsScore,
      breakdown,
      missingKeywords,
      suggestions,
      keywordPlacement,
      aiRaw: aiResult?.raw || "",
      resumeVersions: [{ label: "Original", text: resumeText, createdAt: new Date() }]
    };

    let saved = null;
    let savedToDb = false;
    try {
      saved = await ResumeAnalysis.create(analysisPayload);
      savedToDb = true;
    } catch (error) {
      // Return analysis anyway (useful for demos if DB is down)
      saved = { ...analysisPayload, createdAt: new Date() };
      savedToDb = false;
    }

    res.json({
      message: "Analysis complete",
      aiResult,
      saved,
      savedToDb
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
