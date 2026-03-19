import ResumeAnalysis from "../models/ResumeAnalysis.js";
import { renderScoreVisualization } from "../utils/visualization.js";

export const listMyAnalysesController = async (req, res) => {
  try {
    const items = await ResumeAnalysis.find({ user: req.user?.id })
      .sort({ createdAt: -1 })
      .limit(25)
      .select(
        "atsScore breakdown missingKeywords suggestions keywordPlacement rewrite.status rewrite.createdAt interviewPack.createdAt createdAt"
      );

    res.json({ items });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getMyAnalysisController = async (req, res) => {
  try {
    const item = await ResumeAnalysis.findOne({
      _id: req.params.id,
      user: req.user?.id
    });

    if (!item) return res.status(404).json({ error: "Analysis not found" });

    res.json({
      item,
      visualization: renderScoreVisualization(item)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteMyAnalysisController = async (req, res) => {
  try {
    const deleted = await ResumeAnalysis.findOneAndDelete({
      _id: req.params.id,
      user: req.user?.id
    });

    if (!deleted) return res.status(404).json({ error: "Analysis not found" });

    res.json({ message: "Analysis deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
