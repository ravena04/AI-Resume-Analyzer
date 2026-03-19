import ResumeAnalysis from "../models/ResumeAnalysis.js";
import { chatWithResume } from "../services/chatService.js";

const CHAT_LIMIT = 30;

export const getChatHistoryController = async (req, res) => {
  try {
    const analysis = await ResumeAnalysis.findOne({
      _id: req.params.id,
      user: req.user?.id
    }).select("chat createdAt atsScore breakdown");

    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    res.json({
      analysisId: analysis._id,
      chat: analysis.chat || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const askChatController = async (req, res) => {
  try {
    const { message } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: "Message is required" });
    }

    const analysis = await ResumeAnalysis.findOne({
      _id: req.params.id,
      user: req.user?.id
    });

    if (!analysis) return res.status(404).json({ error: "Analysis not found" });

    const history = (analysis.chat || []).map((m) => ({
      role: m.role,
      content: m.content
    }));

    let reply = "";
    try {
      reply = await chatWithResume({
        resumeText: analysis.activeResumeText || analysis.rewrite?.fullText || analysis.resumeText,
        jobDescription: analysis.jobDescription,
        breakdown: analysis.breakdown,
        missingKeywords: analysis.missingKeywords,
        suggestions: analysis.suggestions,
        history,
        message
      });
    } catch (error) {
      let msg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        "Chat failed";
      if (msg && typeof msg === "object") {
        msg = msg.message || JSON.stringify(msg);
      }
      msg = String(msg);
      return res.status(502).json({ error: msg });
    }

    analysis.chat = [
      ...(analysis.chat || []),
      { role: "user", content: String(message).trim() },
      { role: "assistant", content: String(reply).trim() }
    ].slice(-CHAT_LIMIT);

    await analysis.save();

    res.json({
      analysisId: analysis._id,
      reply,
      chat: analysis.chat
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
