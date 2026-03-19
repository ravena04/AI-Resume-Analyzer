import mongoose from "mongoose";

const breakdownSchema = new mongoose.Schema(
  {
    keywordMatch: { type: Number, default: 0 },
    formatting: { type: Number, default: 0 },
    impactBullets: { type: Number, default: 0 },
    skillsMatch: { type: Number, default: 0 }
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const resumeVersionSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Version" },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const keywordPlacementSchema = new mongoose.Schema(
  {
    keyword: { type: String, required: true },
    where: { type: String, default: "Skills" },
    example: { type: String, default: "" }
  },
  { _id: false }
);

const rewriteSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["none", "generated", "accepted"], default: "none" },
    fullText: { type: String, default: "" },
    highlights: { type: [String], default: [] },
    createdAt: { type: Date }
  },
  { _id: false }
);

const interviewPackSchema = new mongoose.Schema(
  {
    role: { type: String, default: "SDE" },
    dsaTopics: { type: [String], default: [] },
    systemDesignPrompts: { type: [String], default: [] },
    behavioralQuestions: { type: [String], default: [] },
    projectDeepDive: { type: [String], default: [] },
    createdAt: { type: Date }
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  atsScore: {
    type: Number,
    default: 0
  },
  breakdown: {
    type: breakdownSchema,
    default: () => ({})
  },
  resumeText: String,
  activeResumeText: String,
  jobDescription: String,
  missingKeywords: [String],
  suggestions: [String],
  keywordPlacement: {
    type: [keywordPlacementSchema],
    default: []
  },
  aiRaw: String,
  rewrite: {
    type: rewriteSchema,
    default: () => ({})
  },
  interviewPack: {
    type: interviewPackSchema,
    default: () => ({})
  },
  resumeVersions: {
    type: [resumeVersionSchema],
    default: []
  },
  chat: {
    type: [chatMessageSchema],
    default: []
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model("ResumeAnalysis", resumeSchema);
