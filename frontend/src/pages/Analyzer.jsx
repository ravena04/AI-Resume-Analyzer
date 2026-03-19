import { useMemo, useState } from "react";
import API from "../api/axios";
import { Link, useNavigate } from "react-router-dom";
import ResumeChat from "../components/ResumeChat";
import toErrorMessage from "../utils/toErrorMessage";

const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

function ProgressRow({ label, value }) {
  const percent = clamp(value);
  return (
    <div className="grid grid-cols-[140px_1fr_56px] items-center gap-3">
      <div className="text-sm text-slate-300">{label}</div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="text-right text-sm tabular-nums text-slate-400">{percent}%</div>
    </div>
  );
}

function PillList({ items, emptyText = "—" }) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) {
    return <div className="text-sm text-slate-400">{emptyText}</div>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((x, idx) => (
        <span
          key={`${x}-${idx}`}
          className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200"
        >
          {String(x)}
        </span>
      ))}
    </div>
  );
}

export default function Analyzer() {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fileHint = useMemo(() => {
    if (!file) return "Upload a PDF or DOCX resume to start.";
    const sizeMb = (file.size / 1024 / 1024).toFixed(2);
    return `${file.name} • ${sizeMb} MB`;
  }, [file]);

  const analyzeResume = async () => {
    setError("");
    setResult(null);

    if (!file) {
      setError("Please upload a PDF or DOCX resume first.");
      return;
    }

    const name = (file.name || "").toLowerCase();
    if (file.type) {
      const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
      const isDocx =
        file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        name.endsWith(".docx");
      if (!isPdf && !isDocx) {
        setError("Only PDF or DOCX resumes are supported. Please upload a .pdf or .docx file.");
        return;
      }
    }

    if (!jobDescription.trim()) {
      setError("Please paste the job description.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("jobDescription", jobDescription);

    setLoading(true);
    try {
      const res = await API.post("/resume/analyze", formData);
      setResult(res.data);
    } catch (e) {
      const message = toErrorMessage(e);
      if (e?.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const saved = result?.saved || null;
  const analysis = saved || result?.analysis || null;
  const analysisId = analysis?._id || null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Analyze Resume</h1>
          <p className="mt-1 text-sm text-slate-300">
            Upload your resume and compare it to a job description to get an ATS score and improvement plan.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
        >
          View dashboard
        </Link>
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-200">
          {String(error)}
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Resume</h2>
              <p className="mt-1 text-sm text-slate-300">{fileHint}</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
              PDF / DOCX
            </span>
          </div>

          <div className="mt-4">
            <label className="group relative block cursor-pointer rounded-2xl border border-dashed border-white/15 bg-slate-950/20 px-5 py-6 text-center transition hover:bg-white/5">
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-2xl bg-white/5 text-white ring-1 ring-white/10">
                ⬆
              </div>
              <div className="text-sm font-semibold text-white">Upload Resume</div>
              <div className="mt-1 text-xs text-slate-400">
                Drag & drop isn’t required — click to choose a file.
              </div>
            </label>
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-semibold text-white">Job description</h2>
            <p className="mt-1 text-sm text-slate-300">
              Paste the JD you’re applying to. The score is based on matching keywords + structure.
            </p>
            <textarea
              value={jobDescription}
              placeholder="Paste job description here…"
              onChange={(e) => setJobDescription(e.target.value)}
              className="mt-3 h-48 w-full resize-none rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
            />
          </div>

          <button
            disabled={loading}
            onClick={analyzeResume}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Analyzing…" : "Analyze Resume"}
          </button>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          {!analysis ? (
            <div className="grid h-full place-items-center rounded-2xl border border-white/10 bg-slate-950/20 p-8 text-center">
              <div>
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white/5 ring-1 ring-white/10">
                  ✨
                </div>
                <div className="text-base font-semibold text-white">Results appear here</div>
                <div className="mt-1 text-sm text-slate-300">
                  Upload a PDF + job description, then click analyze.
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    ATS Score
                  </div>
                  <div className="mt-1 text-5xl font-extrabold tracking-tight text-white">
                    {clamp(analysis.atsScore)}
                  </div>
                </div>
                <div className="text-sm text-slate-300">
                  {new Date(analysis.createdAt || Date.now()).toLocaleString()}
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <ProgressRow label="Keyword Match" value={analysis.breakdown?.keywordMatch} />
                <ProgressRow label="Formatting" value={analysis.breakdown?.formatting} />
                <ProgressRow label="Impact Bullets" value={analysis.breakdown?.impactBullets} />
                <ProgressRow label="Skills Match" value={analysis.breakdown?.skillsMatch} />
              </div>

              <div className="mt-8 grid gap-6">
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Suggestions
                  </div>
                  <PillList items={analysis.suggestions} emptyText="No suggestions returned." />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Missing keywords
                  </div>
                  <PillList items={analysis.missingKeywords} emptyText="No missing keywords returned." />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Ask AI coach
                  </div>
                  <ResumeChat analysisId={analysisId} />
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </main>

  );
}
