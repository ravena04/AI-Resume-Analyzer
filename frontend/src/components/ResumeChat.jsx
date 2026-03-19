import { useEffect, useMemo, useRef, useState } from "react";
import API from "../api/axios";
import toErrorMessage from "../utils/toErrorMessage";

const cx = (...parts) => parts.filter(Boolean).join(" ");

export default function ResumeChat({ analysisId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [bootLoading, setBootLoading] = useState(false);
  const [error, setError] = useState("");

  const listRef = useRef(null);

  const canChat = Boolean(analysisId);

  const quickPrompts = useMemo(
    () => [
      "Rewrite my top 3 experience bullets to be more impactful (action + metric).",
      "What keywords should I add for this job? Suggest exactly where to place them.",
      "How can I improve formatting to be more ATS-friendly?",
      "Suggest a 3-line summary tailored for this job description."
    ],
    []
  );

  const scrollToBottom = () => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  };

  useEffect(() => {
    if (!canChat) return;
    let mounted = true;

    const load = async () => {
      setError("");
      setBootLoading(true);
      try {
        const res = await API.get(`/chat/analysis/${analysisId}`);
        if (!mounted) return;
        setMessages(res.data?.chat || []);
        setTimeout(scrollToBottom, 0);
      } catch (e) {
        if (!mounted) return;
        setError(toErrorMessage(e));
      } finally {
        if (!mounted) return;
        setBootLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [analysisId, canChat]);

  const send = async (text) => {
    const content = String(text || "").trim();
    if (!content || !canChat) return;

    setError("");
    setLoading(true);
    setInput("");

    const optimistic = [
      ...messages,
      { role: "user", content, createdAt: new Date().toISOString() }
    ];
    setMessages(optimistic);
    setTimeout(scrollToBottom, 0);

    try {
      const res = await API.post(`/chat/analysis/${analysisId}`, { message: content });
      setMessages(res.data?.chat || optimistic);
      setTimeout(scrollToBottom, 0);
    } catch (e) {
      setError(toErrorMessage(e));
      // revert input on failure
      setMessages(messages);
      setInput(content);
    } finally {
      setLoading(false);
    }
  };

  if (!canChat) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-950/20 p-4 text-sm text-slate-300">
        Chat is available after the analysis is saved. Make sure MongoDB is running so the analysis gets stored.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/20">
      <div className="flex items-start justify-between gap-4 border-b border-white/10 px-4 py-3">
        <div>
          <div className="text-sm font-semibold text-white">AI Coach</div>
          <div className="text-xs text-slate-400">
            Ask follow-ups like “rewrite bullets”, “tailor summary”, or “keyword gaps”.
          </div>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300">
          Context-aware
        </span>
      </div>

      {error ? (
        <div className="mx-4 mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {String(error)}
        </div>
      ) : null}

      <div className="px-4 py-3">
        <div className="mb-3 flex flex-wrap gap-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              disabled={loading || bootLoading}
              onClick={() => send(p)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {p}
            </button>
          ))}
        </div>

        <div
          ref={listRef}
          className="h-72 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/30 p-3"
        >
          {bootLoading ? (
            <div className="text-sm text-slate-400">Loading chat…</div>
          ) : messages.length === 0 ? (
            <div className="text-sm text-slate-400">
              Ask your first question. Example: “Rewrite my project bullets for this job.”
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((m, idx) => {
                const mine = m.role === "user";
                return (
                  <div
                    key={`${m.role}-${idx}-${m.createdAt || ""}`}
                    className={cx("flex", mine ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cx(
                        "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed",
                        mine
                          ? "bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 text-white"
                          : "border border-white/10 bg-white/5 text-slate-100"
                      )}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })}
              {loading ? (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                    Thinking…
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask the AI coach…"
            className="h-12 min-h-12 flex-1 resize-none rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
          />
          <button
            disabled={loading || bootLoading || !input.trim()}
            onClick={() => send(input)}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
