import mammoth from "mammoth";

export const extractTextFromDOCX = async (buffer) => {
  const result = await mammoth.extractRawText({ buffer });
  return result.value || "";
};

