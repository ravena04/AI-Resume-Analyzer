import axios from "axios";
import { safeJsonParse } from "../utils/analysisUtils.js";

const getGroqModel = () => process.env.GROQ_ANALYSIS_MODEL || process.env.GROQ_MODEL || "llama-3.1-8b-instant";

const callGroq = async ({ model, messages }) => {
  const response = await axios.post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model,
      messages
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      }
    }
  );

  return response.data.choices?.[0]?.message?.content || "";
};

export const analyzeResume = async (resumeText, jobDescription) => {

const prompt = `
Analyze the resume against the job description.

Return JSON format:
{
  atsScore: number,
  breakdown: {
    keywordMatch: number,   // 0-100
    formatting: number,     // 0-100
    impactBullets: number,  // 0-100
    skillsMatch: number     // 0-100
  },
  keywordPlacement: [
    { keyword: string, where: "Skills"|"Projects"|"Experience"|"Summary", example: string }
  ],
  missingKeywords: [],
  suggestions: []
}

Resume:
${resumeText}

Job Description:
${jobDescription}
`;

const content = await callGroq({
  model: getGroqModel(),
  messages: [{ role: "user", content: prompt }]
});
return {
  raw: content,
  parsed: safeJsonParse(content)
};

};

export const generateRewrite = async ({ resumeText, jobDescription }) => {
  const prompt = `
You are an expert SDE resume writer.
Rewrite the resume to maximize ATS and recruiter readability for the given job description.

Rules:
- Do NOT invent experience. Rephrase and strengthen existing content only.
- Use strong action verbs and add measurable impact *only if* the resume already contains numbers or clear outcomes.
- Output must be plain text, ATS-friendly, with clear section headings.

Return JSON only:
{
  fullText: string,        // the improved resume (plain text)
  highlights: string[]     // 5-8 quick improvements you made
}

Resume:
${resumeText}

Job Description:
${jobDescription}
  `.trim();

  const content = await callGroq({
    model: process.env.GROQ_REWRITE_MODEL || process.env.GROQ_MODEL || "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }]
  });

  return { raw: content, parsed: safeJsonParse(content) };
};

export const generateInterviewPack = async ({ resumeText, jobDescription }) => {
  const prompt = `
You are an SDE interview coach.
Create an interview preparation pack based on the resume and job description.

Return JSON only:
{
  role: "SDE",
  dsaTopics: string[],            // 10-15 topics with priority
  systemDesignPrompts: string[],  // 5-8 prompts
  behavioralQuestions: string[],  // 8-12 questions
  projectDeepDive: string[]       // 6-10 questions about projects in the resume
}

Resume:
${resumeText}

Job Description:
${jobDescription}
  `.trim();

  const content = await callGroq({
    model: process.env.GROQ_INTERVIEW_MODEL || process.env.GROQ_MODEL || "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }]
  });

  return { raw: content, parsed: safeJsonParse(content) };
};

export const generateImpactBullets = async ({ resumeText, jobDescription, currentBullet, metrics }) => {
  const prompt = `
You are an SDE resume bullet rewriting assistant.
Rewrite the given bullet to be more impactful and ATS-friendly.

Constraints:
- Do not invent facts. You may only use the provided resume context and metrics.
- Provide 3 variants: concise, balanced, aggressive.

Return JSON only:
{
  variants: string[]
}

Current bullet:
${currentBullet}

Optional metrics/context (may be empty):
${metrics}

Resume context:
${resumeText}

Job description context:
${jobDescription}
  `.trim();

  const content = await callGroq({
    model: process.env.GROQ_IMPACT_MODEL || process.env.GROQ_MODEL || "llama-3.1-8b-instant",
    messages: [{ role: "user", content: prompt }]
  });

  return { raw: content, parsed: safeJsonParse(content) };
};
