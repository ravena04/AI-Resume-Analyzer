import multer from "multer";

const storage = multer.memoryStorage();

const isProbablyPdfOrDocx = (file) => {
  const mime = (file?.mimetype || "").toLowerCase();
  const name = (file?.originalname || "").toLowerCase();
  const isPdf = mime === "application/pdf" || name.endsWith(".pdf");
  const isDocx =
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx");
  return isPdf || isDocx;
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (!isProbablyPdfOrDocx(file)) {
      return cb(new Error("Only PDF or DOCX resumes are supported. Please upload a .pdf or .docx file."));
    }
    cb(null, true);
  }
});

export default upload;
