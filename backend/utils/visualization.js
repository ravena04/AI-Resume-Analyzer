const clampPercent = (value) => {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return 0;
  return Math.max(0, Math.min(100, Math.round(numberValue)));
};

export const renderBar = (percent, width = 10) => {
  const p = clampPercent(percent);
  const filled = Math.round((p / 100) * width);
  return `${"█".repeat(filled)}${"░".repeat(Math.max(0, width - filled))} ${p}%`;
};

export const renderScoreVisualization = ({ atsScore, breakdown } = {}) => {
  const b = breakdown || {};
  const lines = [
    `ATS Score: ${clampPercent(atsScore)}`,
    "",
    `Keyword Match     ${renderBar(b.keywordMatch, 10)}`,
    `Formatting        ${renderBar(b.formatting, 10)}`,
    `Impact Bullets    ${renderBar(b.impactBullets, 10)}`,
    `Skills Match      ${renderBar(b.skillsMatch, 10)}`
  ];
  return lines.join("\n");
};

