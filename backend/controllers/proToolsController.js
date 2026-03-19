import ResumeAnalysis from "../models/ResumeAnalysis.js";
import mongoose from "mongoose";
import {
  generateImpactBullets,
  generateInterviewPack,
  generateRewrite
} from "../services/aiService.js";
import { buildAtsTemplateDocxBuffer, buildResumeDocxBuffer, buildResumePdfBuffer } from "../utils/exportUtils.js";

const getUserScopedAnalysis = async (req) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) return null;

  return await ResumeAnalysis.findOne({
    _id: id,
    user: req.user?.id
  });
};

export const generateRewriteController = async (req, res) => {
  try {
    const analysis = await getUserScopedAnalysis(req);
    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    const resumeText = analysis.activeResumeText || analysis.resumeText || "";

    const ai = await generateRewrite({
      resumeText,
      jobDescription: analysis.jobDescription || ""
    });

    const parsed = ai?.parsed || {};
    const fullText = typeof parsed.fullText === "string" ? parsed.fullText : "";
    const highlights = Array.isArray(parsed.highlights) ? parsed.highlights : [];

    analysis.rewrite = {
      status: fullText ? "generated" : "none",
      fullText,
      highlights,
      createdAt: new Date()
    };
    await analysis.save();

    res.json({ rewrite: analysis.rewrite, aiRaw: ai.raw || "" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const acceptRewriteController = async (req, res) => {
  try {
    const analysis = await getUserScopedAnalysis(req);
    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    const candidate = typeof req.body?.text === "string" ? req.body.text : "";
    const rewritten = candidate.trim() ? candidate : analysis.rewrite?.fullText;
    if (!rewritten) return res.status(400).json({ error: "No rewrite found. Generate a rewrite first." });

    analysis.activeResumeText = rewritten;
    analysis.rewrite.status = "accepted";
    analysis.rewrite.fullText = rewritten;
    analysis.resumeVersions = [
      ...(analysis.resumeVersions || []),
      { label: `Rewrite (${new Date().toLocaleDateString()})`, text: rewritten }
    ].slice(-10);
    await analysis.save();

    res.json({ message: "Rewrite accepted", activeResumeText: analysis.activeResumeText });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const generateInterviewPackController = async (req, res) => {
  try {
    const analysis = await getUserScopedAnalysis(req);
    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    const resumeText = analysis.activeResumeText || analysis.resumeText || "";

    const ai = await generateInterviewPack({
      resumeText,
      jobDescription: analysis.jobDescription || ""
    });
    const parsed = ai?.parsed || {};

    analysis.interviewPack = {
      role: "SDE",
      dsaTopics: Array.isArray(parsed.dsaTopics) ? parsed.dsaTopics : [],
      systemDesignPrompts: Array.isArray(parsed.systemDesignPrompts) ? parsed.systemDesignPrompts : [],
      behavioralQuestions: Array.isArray(parsed.behavioralQuestions) ? parsed.behavioralQuestions : [],
      projectDeepDive: Array.isArray(parsed.projectDeepDive) ? parsed.projectDeepDive : [],
      createdAt: new Date()
    };
    await analysis.save();

    res.json({ interviewPack: analysis.interviewPack, aiRaw: ai.raw || "" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const generateImpactBulletsController = async (req, res) => {
  try {
    const analysis = await getUserScopedAnalysis(req);
    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    const { currentBullet, metrics } = req.body || {};
    if (!currentBullet || !String(currentBullet).trim()) {
      return res.status(400).json({ error: "currentBullet is required" });
    }

    const resumeText = analysis.activeResumeText || analysis.resumeText || "";

    const ai = await generateImpactBullets({
      resumeText,
      jobDescription: analysis.jobDescription || "",
      currentBullet: String(currentBullet).trim(),
      metrics: String(metrics || "").trim()
    });

    const variants = Array.isArray(ai?.parsed?.variants) ? ai.parsed.variants : [];
    res.json({ variants, aiRaw: ai.raw || "" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const exportAnalysisDocxController = async (req, res) => {
  try {
    const analysis = await getUserScopedAnalysis(req);
    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    const text = analysis.activeResumeText || analysis.rewrite?.fullText || analysis.resumeText || "";
    const buffer = await buildResumeDocxBuffer("Resume", text);

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="resume-${analysis._id}.docx"`);
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const exportAnalysisPdfController = async (req, res) => {
  try {
    const analysis = await getUserScopedAnalysis(req);
    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    const text = analysis.activeResumeText || analysis.rewrite?.fullText || analysis.resumeText || "";
    const buffer = await buildResumePdfBuffer("Resume", text);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="resume-${analysis._id}.pdf"`);
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const downloadAtsTemplateDocxController = async (req, res) => {
  try {
    const name = String(req.params.name || "");
    if (name !== "ats") return res.status(404).json({ error: "Template not found" });

    const buffer = await buildAtsTemplateDocxBuffer();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="ATS-Resume-Template.docx"`);
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
