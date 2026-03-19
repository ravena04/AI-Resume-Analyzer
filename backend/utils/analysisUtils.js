const clampPercent = (value) => {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return 0;
  return Math.max(0, Math.min(100, Math.round(numberValue)));
};

export const safeJsonParse = (text) => {
  if (typeof text !== "string") return null;

  const trimmed = text.trim();
  if (!trimmed) return null;

  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutFences);
  } catch {
    // fallthrough
  }

  const firstBrace = withoutFences.indexOf("{");
  const lastBrace = withoutFences.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) return null;

  const candidate = withoutFences.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
};

const tokenize = (text) => {
  const lower = String(text || "").toLowerCase();
  const tokens = lower.match(/[a-z0-9+#.-]{2,}/g) || [];
  const stop = new Set([
    "and", "or", "the", "a", "an", "to", "of", "in", "for", "with", "on", "at", "by",
    "from", "as", "is", "are", "be", "this", "that", "it", "you", "your"
  ]);
  return tokens.filter((t) => !stop.has(t));
};

export const computeMissingKeywords = (resumeText, jobDescription, limit = 12) => {
  const resumeTokens = new Set(tokenize(resumeText));
  const jdTokens = tokenize(jobDescription);

  const counts = new Map();
  for (const token of jdTokens) {
    if (resumeTokens.has(token)) continue;
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  const ranked = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length || a[0].localeCompare(b[0]))
    .map(([token]) => token);

  return ranked.slice(0, Math.max(0, limit));
};

export const computeSuggestions = (breakdown) => {
  const b = breakdown || {};
  const suggestions = [];

  if (clampPercent(b.keywordMatch) < 65) {
    suggestions.push("Tailor your resume to the job description: mirror key skills, tools, and keywords from the JD.");
  }

  if (clampPercent(b.skillsMatch) < 60) {
    suggestions.push("Add a focused Skills section and include the exact technologies mentioned in the JD (where you truly have experience).");
  }

  if (clampPercent(b.impactBullets) < 60) {
    suggestions.push("Rewrite experience bullets using action verbs + measurable impact (e.g., \"Improved X by 25%\", \"Reduced latency by 120ms\").");
  }

  if (clampPercent(b.formatting) < 70) {
    suggestions.push("Improve formatting: clear section headings (Experience, Projects, Skills), consistent dates, and 1–2 pages max.");
  }

  if (suggestions.length === 0) {
    suggestions.push("Good baseline. Next: tighten bullet points, prioritize the most relevant projects, and add measurable outcomes.");
  }

  return suggestions.slice(0, 6);
};

const classifyKeyword = (keyword) => {
  const k = String(keyword || "").toLowerCase();
  if (!k) return "Skills";
  if (/(react|node|express|mongodb|mongoose|sql|postgres|mysql|redis|docker|kubernetes|aws|azure|gcp|typescript|javascript|java|python|c\+\+|c#)/.test(k)) {
    return "Skills";
  }
  if (/(api|microservice|backend|frontend|full[- ]?stack|scalable|performance|latency|cache|database|pipeline|ci\/cd|testing|unit|integration)/.test(k)) {
    return "Experience";
  }
  if (/(project|built|implemented|developed|designed)/.test(k)) {
    return "Projects";
  }
  return "Skills";
};

export const computeKeywordPlacement = (missingKeywords, limit = 12) => {
  const list = Array.isArray(missingKeywords) ? missingKeywords : [];
  return list.slice(0, limit).map((keyword) => {
    const where = classifyKeyword(keyword);
    const example =
      where === "Skills"
        ? `Add "${keyword}" to your Skills section (only if you actually used it).`
        : where === "Projects"
          ? `Add a bullet in Projects showing where you used "${keyword}" and what you shipped.`
          : `Add a bullet in Experience mentioning "${keyword}" with a measurable result.`;
    return { keyword, where, example };
  });
};

export const computeBreakdown = (resumeText, jobDescription) => {
  const resumeTokens = new Set(tokenize(resumeText));
  const jdTokens = tokenize(jobDescription);

  const uniqueJd = Array.from(new Set(jdTokens));
  const matched = uniqueJd.filter((t) => resumeTokens.has(t)).length;
  const keywordMatch = uniqueJd.length ? (matched / uniqueJd.length) * 100 : 0;

  const resume = String(resumeText || "");
  const lines = resume.split(/\r?\n/);
  const bulletLines = lines.filter((l) => /^\s*[-*•]\s+/.test(l));
  const hasSections = /(experience|education|skills|projects|summary)/i.test(resume);
  const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(resume);
  const hasPhone = /(\+?\d[\d\s().-]{7,}\d)/.test(resume);

  const formatting = (hasSections ? 40 : 0) + (hasEmail ? 30 : 0) + (hasPhone ? 30 : 0);

  const actionVerbs = /(built|led|owned|delivered|improved|increased|reduced|optimized|designed|implemented|created|launched|automated)/i;
  const hasMetrics = /\b\d+(\.\d+)?\s*(%|x|ms|s|mins|hours|days|weeks|months|years|users|requests|latency|cost|revenue)\b/i;
  const impactHits = bulletLines.filter((l) => actionVerbs.test(l) && hasMetrics.test(l)).length;
  const impactBullets = bulletLines.length ? (impactHits / Math.min(8, bulletLines.length)) * 100 : 0;

  const commonSkills = [
    "javascript", "typescript", "node", "react", "express", "mongodb", "mongoose",
    "python", "java", "sql", "docker", "kubernetes", "aws", "azure", "gcp"
  ];
  const skillsInJd = commonSkills.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(jobDescription || ""));
  const skillsMatched = skillsInJd.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(resumeText || "")).length;
  const skillsMatch = skillsInJd.length ? (skillsMatched / skillsInJd.length) * 100 : 0;

  return {
    keywordMatch: clampPercent(keywordMatch),
    formatting: clampPercent(formatting),
    impactBullets: clampPercent(impactBullets),
    skillsMatch: clampPercent(skillsMatch)
  };
};

export const computeAtsFromBreakdown = (breakdown) => {
  const keyword = clampPercent(breakdown?.keywordMatch);
  const formatting = clampPercent(breakdown?.formatting);
  const impact = clampPercent(breakdown?.impactBullets);
  const skills = clampPercent(breakdown?.skillsMatch);
  return clampPercent(keyword * 0.4 + skills * 0.3 + impact * 0.2 + formatting * 0.1);
};
