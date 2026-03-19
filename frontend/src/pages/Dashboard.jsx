import { useEffect, useMemo, useRef, useState } from "react";
import API from "../api/axios";
import { Link, useNavigate } from "react-router-dom";
import ResumeChat from "../components/ResumeChat";
import toErrorMessage from "../utils/toErrorMessage";
import downloadFile from "../utils/downloadFile";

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

export default function Dashboard() {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [rewriteDraft, setRewriteDraft] = useState("");
  const [impactBullet, setImpactBullet] = useState("");
  const [impactMetrics, setImpactMetrics] = useState("");
  const [impactVariants, setImpactVariants] = useState([]);

  const selected = useMemo(() => {
    const base = analyses.find((a) => a._id === selectedId) || analyses[0] || null;
    if (!base) return null;
    if (selectedDetail && selectedDetail._id === base._id) return selectedDetail;
    return base;
  }, [analyses, selectedId, selectedDetail]);

  const load = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await API.get("/dashboard/analyses");
      const items = res.data?.items || [];
      setAnalyses(items);
      setSelectedId((prev) => prev || items[0]?._id || "");
      setSelectedDetail(null);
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

  const loadDetail = async (id) => {
    if (!id) return;
    try {
      const res = await API.get(`/dashboard/analyses/${id}`);
      const item = res.data?.item || null;
      setSelectedDetail(item);
      setRewriteDraft(item?.rewrite?.fullText || "");
      setImpactVariants([]);
      setImpactBullet("");
      setImpactMetrics("");
    } catch (e) {
      const message = toErrorMessage(e);
      if (e?.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }
      setError(message);
    }
  };

  const showToast = (message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message: String(message || ""), type });
    toastTimerRef.current = setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const deleteAnalysis = async (id) => {
    if (!id) return;

    setError("");
    setDeletingId(id);
    try {
      await API.delete(`/dashboard/analyses/${id}`);
      setAnalyses((prev) => prev.filter((a) => a._id !== id));
      setSelectedId((prev) => (prev === id ? "" : prev));
      setSelectedDetail((prev) => (prev?._id === id ? null : prev));
      showToast("Deleted successfully");
    } catch (e) {
      const message = toErrorMessage(e);
      if (e?.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }
      setError(message);
    } finally {
      setDeletingId("");
      setConfirmDeleteId("");
    }
  };

  const runAction = async (key, fn) => {
    setError("");
    setActionLoading(key);
    try {
      await fn();
    } catch (e) {
      const message = toErrorMessage(e);
      if (e?.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }
      setError(message);
      showToast(message, "error");
    } finally {
      setActionLoading("");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = selectedId || analyses[0]?._id;
    if (!id) return;
    loadDetail(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      {toast ? (
        <div className="fixed left-1/2 top-4 z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2">
          <div
            role="status"
            aria-live="polite"
            className={[
              "group relative overflow-hidden rounded-2xl border bg-slate-950/70 px-4 py-3 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur",
              toast.type === "success" ? "border-emerald-400/25" : "border-red-400/25"
            ].join(" ")}
          >
            <div
              className={[
                "pointer-events-none absolute inset-x-0 top-0 h-px",
                toast.type === "success"
                  ? "bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent"
                  : "bg-gradient-to-r from-transparent via-red-400/60 to-transparent"
              ].join(" ")}
            />
            <div className="flex items-start gap-3">
              <div
                className={[
                  "mt-0.5 grid h-9 w-9 place-items-center rounded-xl ring-1",
                  toast.type === "success"
                    ? "bg-emerald-500/10 text-emerald-200 ring-emerald-400/20"
                    : "bg-red-500/10 text-red-200 ring-red-400/20"
                ].join(" ")}
              >
                {toast.type === "success" ? "✓" : "!"}
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white">
                  {toast.type === "success" ? "Done" : "Something went wrong"}
                </div>
                <div className="mt-0.5 text-sm text-slate-200/90">{toast.message}</div>
              </div>

              <button
                type="button"
                onClick={() => setToast(null)}
                className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs font-semibold text-slate-200 opacity-80 transition hover:opacity-100"
                aria-label="Close toast"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {confirmDeleteId ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteId("");
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-950/90 p-5 shadow-2xl backdrop-blur">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-red-500/15 text-red-200 ring-1 ring-red-500/20">
                !
              </div>
              <div className="flex-1">
                <div className="text-base font-semibold text-white">Delete analysis?</div>
                <div className="mt-1 text-sm text-slate-300">
                  This will permanently remove the analysis and its chat history. This cannot be undone.
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId("")}
                disabled={deletingId === confirmDeleteId}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteAnalysis(confirmDeleteId)}
                disabled={deletingId === confirmDeleteId}
                className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingId === confirmDeleteId ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-300">
            Your recent analyses with ATS score breakdown and actionable feedback.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/analyzer"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110"
          >
            New analysis
          </Link>
          <button
            onClick={load}
            className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-200">
          {String(error)}
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-[360px_1fr]">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent analyses</h2>
            <span className="text-xs text-slate-400">{analyses.length}</span>
          </div>

          {analyses.length === 0 && !loading ? (
            <div className="rounded-xl border border-white/10 bg-slate-950/30 p-4 text-sm text-slate-300">
              No analyses yet. Run your first analysis to see results here.
            </div>
          ) : (
            <div className="space-y-2">
              {analyses.map((item) => {
                const active = item._id === (selected?._id || "");
                const deleting = deletingId === item._id;
                return (
                  <div
                    key={item._id}
                    className={[
                      "w-full rounded-xl border px-4 py-3 text-left transition",
                      active
                        ? "border-indigo-500/35 bg-indigo-500/10"
                        : "border-white/10 bg-slate-950/20 hover:bg-white/5"
                    ].join(" ")}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedId(item._id)}
                        className="flex-1 text-left"
                        aria-label="Open analysis"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-semibold text-white">
                            ATS {clamp(item.atsScore)}
                          </div>
                          <span className="text-xs text-slate-400">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400"
                            style={{ width: `${clamp(item.atsScore)}%` }}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {item.rewrite?.status && item.rewrite.status !== "none" ? (
                            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-200">
                              Rewrite: {item.rewrite.status}
                            </span>
                          ) : null}
                          {item.interviewPack?.createdAt ? (
                            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-200">
                              Interview pack
                            </span>
                          ) : null}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item._id)}
                        disabled={deleting || loading}
                        className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label="Delete analysis"
                        title="Delete"
                      >
                        {deleting ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          {!selected ? (
            <div className="text-sm text-slate-300">Select an analysis to view details.</div>
          ) : (
            <>
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    ATS Score
                  </div>
                  <div className="mt-1 text-5xl font-extrabold tracking-tight text-white">
                    {clamp(selected.atsScore)}
                  </div>
                </div>
                <div className="text-sm text-slate-300">
                  {new Date(selected.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <ProgressRow label="Keyword Match" value={selected.breakdown?.keywordMatch} />
                <ProgressRow label="Formatting" value={selected.breakdown?.formatting} />
                <ProgressRow label="Impact Bullets" value={selected.breakdown?.impactBullets} />
                <ProgressRow label="Skills Match" value={selected.breakdown?.skillsMatch} />
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Suggestions
                  </div>
                  <PillList items={selected.suggestions} emptyText="No suggestions returned." />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Missing keywords
                  </div>
                  <PillList items={selected.missingKeywords} emptyText="No missing keywords returned." />
                </div>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-slate-950/20 p-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Keyword placement map
                  </div>
                  {Array.isArray(selected.keywordPlacement) && selected.keywordPlacement.length ? (
                    <div className="space-y-2">
                      {selected.keywordPlacement.slice(0, 10).map((k) => (
                        <div
                          key={k.keyword}
                          className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="font-semibold text-white">{k.keyword}</div>
                            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-200">
                              {k.where}
                            </span>
                          </div>
                          <div className="mt-1 text-sm text-slate-300">{k.example}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-slate-400">No placement suggestions available yet.</div>
                  )}
                </div>

                <div className="rounded-2xl border border-white/10 bg-slate-950/20 p-4">
                  <div className="mb-3">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Export & templates
                    </div>
                    <div className="mt-1 text-sm text-slate-300">Download your resume or ATS template.</div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        runAction("export-docx", () =>
                          downloadFile(`/resume/analyses/${selected._id}/export.docx`, `resume-${selected._id}.docx`)
                        )
                      }
                      disabled={actionLoading === "export-docx"}
                      className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {actionLoading === "export-docx" ? "Downloading…" : "Export DOCX"}
                    </button>
                    <button
                      onClick={() =>
                        runAction("export-pdf", () =>
                          downloadFile(`/resume/analyses/${selected._id}/export.pdf`, `resume-${selected._id}.pdf`)
                        )
                      }
                      disabled={actionLoading === "export-pdf"}
                      className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {actionLoading === "export-pdf" ? "Downloading…" : "Export PDF"}
                    </button>
                    <button
                      onClick={() =>
                        runAction("template-ats", () => downloadFile(`/resume/templates/ats.docx`, "ATS-Resume-Template.docx"))
                      }
                      disabled={actionLoading === "template-ats"}
                      className="rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {actionLoading === "template-ats" ? "Downloading…" : "ATS Template"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-slate-950/20 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Rewrite resume
                      </div>
                      <div className="mt-1 text-sm text-slate-300">
                        Generate an ATS-friendly rewrite tailored for this job description.
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          runAction("rewrite-generate", async () => {
                            await API.post(`/resume/analyses/${selected._id}/rewrite`);
                            await loadDetail(selected._id);
                            showToast("Rewrite generated", "success");
                          })
                        }
                        disabled={actionLoading === "rewrite-generate"}
                        className="rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {actionLoading === "rewrite-generate" ? "Generating…" : "Generate"}
                      </button>
                      <button
                        onClick={() =>
                          runAction("rewrite-accept", async () => {
                            await API.post(`/resume/analyses/${selected._id}/rewrite/accept`, { text: rewriteDraft });
                            await loadDetail(selected._id);
                            showToast("Rewrite applied", "success");
                          })
                        }
                        disabled={!rewriteDraft.trim() || actionLoading === "rewrite-accept"}
                        className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {actionLoading === "rewrite-accept" ? "Saving…" : "Accept changes"}
                      </button>
                    </div>
                  </div>

                  {selectedDetail?.rewrite?.highlights?.length ? (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {selectedDetail.rewrite.highlights.slice(0, 8).map((h) => (
                        <span
                          key={h}
                          className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <textarea
                    value={rewriteDraft}
                    onChange={(e) => setRewriteDraft(e.target.value)}
                    placeholder="Generate a rewrite to see it here…"
                    className="h-64 w-full resize-none rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
                  />
                </div>

                <div className="rounded-2xl border border-white/10 bg-slate-950/20 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Interview pack (SDE)
                      </div>
                      <div className="mt-1 text-sm text-slate-300">
                        DSA + System Design + Behavioral questions tailored to your resume.
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        runAction("interview-pack", async () => {
                          await API.post(`/resume/analyses/${selected._id}/interview-pack`);
                          await loadDetail(selected._id);
                          showToast("Interview pack generated", "success");
                        })
                      }
                      disabled={actionLoading === "interview-pack"}
                      className="rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {actionLoading === "interview-pack" ? "Generating…" : "Generate"}
                    </button>
                  </div>

                  {selectedDetail?.interviewPack?.dsaTopics?.length ? (
                    <div className="space-y-4">
                      <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          DSA topics
                        </div>
                        <PillList items={selectedDetail.interviewPack.dsaTopics.slice(0, 14)} emptyText="—" />
                      </div>
                      <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          System design prompts
                        </div>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-200">
                          {selectedDetail.interviewPack.systemDesignPrompts.slice(0, 8).map((q) => (
                            <li key={q}>{q}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Behavioral
                        </div>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-200">
                          {selectedDetail.interviewPack.behavioralQuestions.slice(0, 8).map((q) => (
                            <li key={q}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
                      Generate to get an interview prep pack (topics + prompts + questions).
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-white/10 bg-slate-950/20 p-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Impact bullet builder
                </div>
                <div className="mt-1 text-sm text-slate-300">
                  Paste one bullet and optional metrics; get 3 stronger variants.
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <textarea
                    value={impactBullet}
                    onChange={(e) => setImpactBullet(e.target.value)}
                    placeholder='Current bullet (e.g., "Built a REST API for …")'
                    className="h-28 w-full resize-none rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
                  />
                  <textarea
                    value={impactMetrics}
                    onChange={(e) => setImpactMetrics(e.target.value)}
                    placeholder='Optional metrics/context (e.g., "reduced latency 120ms, 5k users/day, cache hit 80%")'
                    className="h-28 w-full resize-none rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      runAction("impact", async () => {
                        const res = await API.post(`/resume/analyses/${selected._id}/impact`, {
                          currentBullet: impactBullet,
                          metrics: impactMetrics
                        });
                        setImpactVariants(res.data?.variants || []);
                        showToast("Generated bullet variants", "success");
                      })
                    }
                    disabled={!impactBullet.trim() || actionLoading === "impact"}
                    className="rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {actionLoading === "impact" ? "Generating…" : "Generate variants"}
                  </button>
                  <button
                    onClick={() => {
                      setImpactBullet("");
                      setImpactMetrics("");
                      setImpactVariants([]);
                    }}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                  >
                    Reset
                  </button>
                </div>

                {impactVariants.length ? (
                  <div className="mt-4 space-y-2">
                    {impactVariants.slice(0, 3).map((v, idx) => (
                      <div
                        key={`${idx}-${v}`}
                        className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-100"
                      >
                        {v}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mt-8">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Ask AI coach
                </div>
                <ResumeChat analysisId={selected?._id || null} />
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
