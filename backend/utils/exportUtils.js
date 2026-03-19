import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph, TextRun } from "docx";

const normalizeText = (text) => String(text || "").replace(/\r\n/g, "\n");

export const buildResumePdfBuffer = async (title, text) => {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const chunks = [];

  doc.on("data", (c) => chunks.push(c));

  doc.fontSize(18).text(String(title || "Resume"), { align: "left" });
  doc.moveDown(0.5);
  doc.fontSize(11);

  const body = normalizeText(text);
  doc.text(body, { align: "left" });

  doc.end();

  return await new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
};

export const buildResumeDocxBuffer = async (title, text) => {
  const lines = normalizeText(text).split("\n");
  const paragraphs = [];

  paragraphs.push(
    new Paragraph({
      children: [new TextRun({ text: String(title || "Resume"), bold: true, size: 36 })]
    })
  );

  for (const line of lines) {
    paragraphs.push(
      new Paragraph({
        children: [new TextRun({ text: line, size: 22 })]
      })
    );
  }

  const document = new Document({
    sections: [{ properties: {}, children: paragraphs }]
  });

  return await Packer.toBuffer(document);
};

export const buildAtsTemplateDocxBuffer = async () => {
  const template = `
YOUR NAME
City, State • phone • email • LinkedIn • GitHub

SUMMARY
1–2 lines: SDE focused summary tailored to the role + strongest tech + impact.

SKILLS
Languages: Java, JavaScript, TypeScript, Python
Frameworks: React, Node.js, Express
Databases: MongoDB, PostgreSQL
Tools: Git, Docker, AWS, CI/CD

EXPERIENCE
Company — Role | Dates
- Action + what you built + tech + measurable impact (%, ms, users, cost).
- Action + scale + reliability/performance improvements.

PROJECTS
Project Name (GitHub) | Tech Stack
- What you built, why it matters, scale, measurable outcomes.
- APIs, auth, caching, DB, testing, deployment.

EDUCATION
Degree — College | Year | CGPA (optional)

ACHIEVEMENTS
- Competitive programming, hackathons, awards, certifications.
  `.trim();

  return buildResumeDocxBuffer("ATS Resume Template", template);
};

