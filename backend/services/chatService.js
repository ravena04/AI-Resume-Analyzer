import axios from "axios";

const getGroqModel = () => process.env.GROQ_CHAT_MODEL || process.env.GROQ_MODEL || "llama-3.1-8b-instant";

const truncate = (text, maxChars) => {
  const s = String(text || "");
  if (s.length <= maxChars) return s;
  return `${s.slice(0, maxChars)}\n\n[TRUNCATED]`;
};

export const chatWithResume = async ({
  resumeText,
  jobDescription,
  breakdown,
  missingKeywords,
  suggestions,
  history,
  message
}) => {
  const system = `
You are a professional placement resume coach and ATS expert.
Be practical and specific. Prefer bullet points and concrete rewrites.
If the user asks for improvements, provide "before -> after" examples.
If information is missing, ask 1-2 clarifying questions.
Never fabricate skills/experience; only suggest edits based on the provided resume/JD.
  `.trim();

  const context = `
Context (resume + job description):
- ATS score breakdown: ${JSON.stringify(breakdown || {})}
- Missing keywords: ${JSON.stringify(missingKeywords || [])}
- Suggestions: ${JSON.stringify(suggestions || [])}

Resume (excerpt):
${truncate(resumeText, 6000)}

Job description (excerpt):
${truncate(jobDescription, 4000)}
  `.trim();

  const messages = [
    { role: "system", content: system },
    { role: "system", content: context },
    ...(Array.isArray(history) ? history : []).slice(-10),
    { role: "user", content: String(message || "").trim() }
  ];

  const response = await axios.post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model: getGroqModel(),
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
