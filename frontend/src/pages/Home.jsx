import { Link, Navigate } from "react-router-dom";

const PRIMARY_GRADIENT = "bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400";

const Pill = ({ children }) => (
  <span className="rounded-full border border-white/10 bg-slate-950/30 px-3 py-1 text-xs text-slate-300">
    {children}
  </span>
);

const Bar = ({ label, value }) => {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="grid grid-cols-[140px_1fr_56px] items-center gap-3">
      <div className="text-sm text-slate-300">{label}</div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10">
        <div className={`${PRIMARY_GRADIENT} h-full rounded-full`} style={{ width: `${v}%` }} />
      </div>
      <div className="text-right text-sm tabular-nums text-slate-400">{Math.round(v)}%</div>
    </div>
  );
};

export default function Home() {
  const token = localStorage.getItem("token");
  if (token) return <Navigate to="/dashboard" replace />;

  return (
    <main className="mx-auto max-w-7xl px-4 py-14">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200">
            Built for SDE placements
            <span className="h-1 w-1 rounded-full bg-white/30" />
            ATS scoring
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Make your resume ATS-ready in minutes.
          </h1>
          <p className="mt-4 max-w-xl text-base text-slate-300">
            Upload a resume (PDF/DOCX) and paste a job description to get an ATS score, keyword gaps, and clear fixes.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/register"
              className={`${PRIMARY_GRADIENT} rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110`}
            >
              Get started
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Login
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Pill>ATS score</Pill>
            <Pill>Keyword match</Pill>
            <Pill>Suggestions</Pill>
            <Pill>Dashboard history</Pill>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-r from-indigo-500/10 via-sky-500/10 to-emerald-400/10 blur-xl" />
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/40 backdrop-blur">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sample report</div>
                <div className="mt-1 text-4xl font-extrabold text-white">
                  74 <span className="text-base font-semibold text-slate-300">ATS</span>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-3 py-2 text-xs text-slate-300">
                Score breakdown
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <Bar label="Keyword Match" value={80} />
              <Bar label="Formatting" value={60} />
              <Bar label="Impact Bullets" value={75} />
              <Bar label="Skills Match" value={55} />
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/30 p-4">
              <div className="text-sm font-semibold text-white">Example suggestion</div>
              <div className="mt-1 text-sm text-slate-300">
                Add missing skills to your Skills section and quantify impact in project bullets (latency, users, time).
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-14 border-t border-white/10 py-6 text-sm text-slate-400">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>© {new Date().getFullYear()} AI Resume Analyzer</div>
          <div className="flex flex-wrap gap-4">
            <Link to="/login" className="hover:text-slate-200">
              Login
            </Link>
            <Link to="/register" className="hover:text-slate-200">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

