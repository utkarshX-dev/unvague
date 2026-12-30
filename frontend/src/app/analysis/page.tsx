"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Edit3,
  Trash2,
  ArrowLeft,
  CheckSquare,
  Square,
  Download,
} from "lucide-react";
import { BriefHeader } from "@/components/BriefHeader";
import { useBriefStore } from "@/stores/briefStore";
import { useAuthStore } from "@/stores/authStore";

type SectionId =
  | "overview"
  | "confirmed"
  | "unclear"
  | "missing"
  | "deliverables"
  | "questions"
  | "editor"
  | "review";

export default function AnalysisDashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    originalRequest,
    analysis,
    toggleDeliverable,
    toggleQuestionResolved,
    deleteQuestion,
    updateConfirmed,
  } = useBriefStore();

  useEffect(() => {
    if (!user) {
      router.replace("/login");
    }
  }, [user, router]);

  const [section, setSection] = useState<SectionId>("overview");
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [followUpText, setFollowUpText] = useState("");
  const [updating, setUpdating] = useState(false);
  const [revision, setRevision] = useState(1);
  const [updateBanner, setUpdateBanner] = useState<string | null>(null);
  const { setOriginalRequest, setAnalysis } = useBriefStore();

  const handleProgressiveUpdate = async () => {
    if (!followUpText.trim() || !analysis) return;
    setUpdating(true);
    setUpdateBanner(null);
    const combined = `${originalRequest}\n\n[Follow-up Info]:\n${followUpText.trim()}`;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/brief/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_text: combined, previous_analysis: analysis }),
      });
      if (res.ok) {
        const data = await res.json();
        setOriginalRequest(combined);
        setAnalysis(data);
        setFollowUpText("");
        setRevision((r) => r + 1);
        setUpdateBanner(
          `Brief progressively updated — Confirmed: ${data.confirmed.length} • Unclear: ${data.unclear.length} • Missing: ${data.missing.length}`
        );
      }
    } finally {
      setUpdating(false);
    }
  };

  if (!analysis) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <BriefHeader />
        <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-20 text-center space-y-4">
          <div className="neo-card p-10 space-y-4">
            <h1 className="font-heading text-3xl font-black">No analysis loaded yet.</h1>
            <p className="text-sm text-muted">
              Paste a client request first to extract confirmed, unclear, and missing requirements.
            </p>
            <Link
              href="/new"
              className="neo-btn px-5 py-2.5 text-xs font-bold inline-block"
              style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
            >
              Go to Input Workspace
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const copyText = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const buildBriefMarkdown = () => {
    const sections = [
      `# ${analysis.project_title}`,
      `\n## Project Overview\n${analysis.project_overview}`,
      `\n## Confirmed Requirements (${analysis.confirmed.length})\n` +
        analysis.confirmed.map((c) => `- **${c.title}**: ${c.description}`).join("\n"),
      `\n## Deliverables (${analysis.deliverables.length})\n` +
        analysis.deliverables.map((d) => `- [${d.completed ? "x" : " "}] **${d.title}**: ${d.description}`).join("\n"),
    ];

    if (analysis.missing.length > 0) {
      sections.push(
        `\n## Pending Decisions (${analysis.missing.length} To Be Confirmed)\n` +
          analysis.missing.map((m) => `- **${m.title}**: To be confirmed (${m.reason})`).join("\n")
      );
    }

    sections.push(
      `\n---\n*Draft project scope document. Unresolved details require client confirmation before development begins.*`
    );

    return sections.join("\n");
  };

  const renderHighlightedOriginal = () => {
    if (!highlightedQuote || !originalRequest.includes(highlightedQuote)) {
      return <p className="text-xs leading-relaxed whitespace-pre-wrap">{originalRequest}</p>;
    }
    const idx = originalRequest.indexOf(highlightedQuote);
    const before = originalRequest.slice(0, idx);
    const after = originalRequest.slice(idx + highlightedQuote.length);
    return (
      <p className="text-xs leading-relaxed whitespace-pre-wrap">
        {before}
        <mark
          className="px-1 py-0.5 border border-border font-bold"
          style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
        >
          {highlightedQuote}
        </mark>
        {after}
      </p>
    );
  };

  const NAV: { id: SectionId; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "confirmed", label: `Confirmed (${analysis.confirmed.length})` },
    { id: "unclear", label: `Unclear (${analysis.unclear.length})` },
    { id: "missing", label: `Missing (${analysis.missing.length})` },
    { id: "deliverables", label: `Deliverables (${analysis.deliverables.length})` },
    { id: "questions", label: `Client Questions (${analysis.questions.length})` },
    { id: "editor", label: "Brief Editor" },
    { id: "review", label: "Final Review" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <BriefHeader />

      <div className="flex-1 max-w-[1440px] mx-auto w-full grid lg:grid-cols-12 gap-6 p-6 items-start">
        {/* Left Navigation */}
        <aside className="lg:col-span-2 neo-card p-3 space-y-1 lg:sticky lg:top-20">
          <Link
            href="/new"
            className="flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-muted hover:text-foreground border-b border-border mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> New Request
          </Link>
          {NAV.map((item) => (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`w-full text-left px-3 py-2 text-xs font-bold border transition-colors ${
                section === item.id
                  ? "border-border"
                  : "border-transparent hover:bg-elevated"
              }`}
              style={
                section === item.id
                  ? { backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }
                  : undefined
              }
            >
              {item.label}
            </button>
          ))}
        </aside>

        {/* Central Analysis Area */}
        <main className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
                Your request has been analyzed.
              </span>
              <span
                className="px-2 py-0.5 border border-border font-mono text-[10px] font-bold uppercase"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                Progressive v{revision}
              </span>
            </div>
            <h1 className="font-heading text-3xl font-black tracking-tight">
              {analysis.project_title}
            </h1>
            <p className="text-sm text-muted">{analysis.project_overview}</p>
            {updateBanner && (
              <div className="border-2 border-border bg-confirmed px-3 py-2 font-mono text-xs font-bold">
                {updateBanner}
              </div>
            )}
          </div>

          {/* 3 Clickable Summary Cards */}
          <div className="grid grid-cols-3 gap-4">
            <button
              onClick={() => setSection("confirmed")}
              className={`neo-card-sm p-4 text-left bg-confirmed hover:opacity-90 ${
                section === "confirmed" ? "ring-2 ring-foreground" : ""
              }`}
            >
              <div className="font-mono text-[10px] font-bold uppercase">Confirmed</div>
              <div className="font-heading text-3xl font-black">{analysis.confirmed.length}</div>
            </button>
            <button
              onClick={() => setSection("unclear")}
              className={`neo-card-sm p-4 text-left bg-unclear hover:opacity-90 ${
                section === "unclear" ? "ring-2 ring-foreground" : ""
              }`}
            >
              <div className="font-mono text-[10px] font-bold uppercase">Unclear</div>
              <div className="font-heading text-3xl font-black">{analysis.unclear.length}</div>
            </button>
            <button
              onClick={() => setSection("missing")}
              className={`neo-card-sm p-4 text-left bg-missing hover:opacity-90 ${
                section === "missing" ? "ring-2 ring-foreground" : ""
              }`}
            >
              <div className="font-mono text-[10px] font-bold uppercase">Missing</div>
              <div className="font-heading text-3xl font-black">{analysis.missing.length}</div>
            </button>
          </div>

          {/* Confirmed Findings */}
          {(section === "overview" || section === "confirmed") && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-black uppercase">Confirmed Requirements</h2>
              {analysis.confirmed.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setHighlightedQuote(c.evidence)}
                  className="neo-card p-4 space-y-2 cursor-pointer hover:bg-elevated/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-bold text-base">{c.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-confirmed">
                        Confirmed
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(c.id);
                          setEditTitle(c.title);
                          setEditDesc(c.description);
                        }}
                        className="p-1 border border-border hover:bg-elevated"
                        title="Edit finding"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {editingId === c.id ? (
                    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full border border-border p-1.5 text-xs font-bold"
                      />
                      <textarea
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full border border-border p-1.5 text-xs"
                      />
                      <button
                        onClick={() => {
                          updateConfirmed(c.id, editTitle, editDesc);
                          setEditingId(null);
                        }}
                        className="neo-btn px-3 py-1 text-xs font-bold"
                        style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm">{c.description}</p>
                  )}
                  <div className="border-l-2 border-border pl-3 font-mono text-[11px] text-muted">
                    Evidence: &ldquo;{c.evidence}&rdquo;
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Unclear Findings */}
          {(section === "overview" || section === "unclear") && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-black uppercase">Unclear Wording</h2>
              {analysis.unclear.map((u) => (
                <div
                  key={u.id}
                  onClick={() => setHighlightedQuote(u.evidence)}
                  className="neo-card p-4 space-y-2 cursor-pointer hover:bg-elevated/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-base">&ldquo;{u.phrase}&rdquo;</span>
                    <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-unclear">
                      Unclear
                    </span>
                  </div>
                  <p className="text-sm">{u.explanation}</p>
                  <p className="text-xs font-bold">Needs clarification: {u.clarification_needed}</p>
                </div>
              ))}
            </section>
          )}

          {/* Missing Decisions */}
          {(section === "overview" || section === "missing") && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-black uppercase">Missing Decisions</h2>
              {analysis.missing.map((m) => (
                <div key={m.id} className="neo-card p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-base">{m.title}</span>
                    <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-missing">
                      Missing • To Be Confirmed
                    </span>
                  </div>
                  <p className="text-sm">{m.reason}</p>
                </div>
              ))}
            </section>
          )}

          {/* Deliverables Checklist */}
          {(section === "overview" || section === "deliverables") && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-black uppercase">Deliverables Checklist</h2>
              <div className="neo-card divide-y divide-border">
                {analysis.deliverables.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => toggleDeliverable(d.id)}
                    className="w-full p-4 flex items-start gap-3 text-left hover:bg-elevated/40"
                  >
                    {d.completed ? (
                      <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className={`text-sm font-bold ${d.completed ? "line-through text-muted" : ""}`}>
                        {d.title}
                      </div>
                      <div className="text-xs text-muted">{d.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Client Questions */}
          {(section === "overview" || section === "questions") && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-black uppercase">
                  Before You Build, Ask These
                </h2>
                <button
                  onClick={() =>
                    copyText(
                      "all-q",
                      analysis.questions.map((q, i) => `${i + 1}. ${q.question}`).join("\n")
                    )
                  }
                  className="neo-btn bg-surface px-3 py-1 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {copiedId === "all-q" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy All Questions
                </button>
              </div>
              {analysis.questions.map((q, idx) => (
                <div key={q.id} className="neo-card p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase">
                      Q{idx + 1} • {q.priority} Priority
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyText(q.id, q.question)}
                        className="p-1 border border-border hover:bg-elevated"
                        title="Copy question"
                      >
                        {copiedId === q.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                      <button
                        onClick={() => toggleQuestionResolved(q.id)}
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase border border-border ${
                          q.resolved ? "bg-confirmed" : "bg-surface"
                        }`}
                      >
                        {q.resolved ? "Resolved" : "Mark Resolved"}
                      </button>
                      <button
                        onClick={() => deleteQuestion(q.id)}
                        className="p-1 border border-border hover:bg-missing"
                        title="Delete question"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <p className={`text-sm font-bold ${q.resolved ? "line-through text-muted" : ""}`}>
                    {q.question}
                  </p>
                  <p className="text-xs text-muted">{q.reason}</p>
                </div>
              ))}
            </section>
          )}

          {/* Brief Editor & Final Review */}
          {(section === "editor" || section === "review") && (
            <section className="neo-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-heading text-lg font-black uppercase">
                  {section === "editor" ? "Structured Brief Draft" : "Final Review & Export"}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      const res = await fetch(
                        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/brief/export-pdf`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            title: analysis.project_title,
                            markdown_content: buildBriefMarkdown(),
                          }),
                        }
                      );
                      if (res.ok) {
                        const blob = await res.blob();
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "unvague-brief.pdf";
                        a.click();
                        URL.revokeObjectURL(url);
                      }
                    }}
                    className="neo-btn bg-surface px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Export PDF
                  </button>
                  <button
                    onClick={() => copyText("brief", buildBriefMarkdown())}
                    className="neo-btn px-4 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
                    style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
                  >
                    {copiedId === "brief" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy Complete Brief
                  </button>
                </div>
              </div>
              <div className="bg-background p-6 border border-border max-h-[600px] overflow-y-auto space-y-6">
                <div className="border-b-2 border-border pb-4 space-y-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                    UNVAGUE &bull; PROJECT BRIEF
                  </div>
                  <h3 className="font-heading text-2xl font-black tracking-tight">
                    {analysis.project_title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">{analysis.project_overview}</p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-heading text-sm font-black uppercase tracking-wider">
                    Confirmed Requirements ({analysis.confirmed.length})
                  </h4>
                  <ul className="space-y-2">
                    {analysis.confirmed.map((c) => (
                      <li key={c.id} className="text-xs leading-relaxed flex items-start gap-2">
                        <span
                          className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: "var(--color-primary)" }}
                        />
                        <span>
                          <strong className="font-bold">{c.title}:</strong> {c.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <h4 className="font-heading text-sm font-black uppercase tracking-wider">
                    Deliverables ({analysis.deliverables.length})
                  </h4>
                  <ul className="space-y-2">
                    {analysis.deliverables.map((d) => (
                      <li key={d.id} className="text-xs leading-relaxed flex items-start gap-2">
                        {d.completed ? (
                          <CheckSquare className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-3.5 h-3.5 shrink-0 mt-0.5 text-muted" />
                        )}
                        <span className={d.completed ? "line-through text-muted" : ""}>
                          <strong className="font-bold">{d.title}:</strong> {d.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {analysis.missing.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-heading text-sm font-black uppercase tracking-wider">
                      Pending Decisions (To Be Confirmed)
                    </h4>
                    <ul className="space-y-2">
                      {analysis.missing.map((m) => (
                        <li key={m.id} className="text-xs leading-relaxed flex items-start gap-2">
                          <span className="px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase border border-border bg-missing shrink-0">
                            TBC
                          </span>
                          <span>
                            <strong className="font-bold">{m.title}:</strong> {m.reason}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="border-t border-border pt-4 text-[11px] italic text-muted">
                  Draft project scope document. Unresolved details require client confirmation before
                  development begins.
                </div>
              </div>
            </section>
          )}
        </main>

        {/* Right Original Request Panel */}
        <aside className="lg:col-span-3 neo-card p-4 space-y-3 lg:sticky lg:top-20">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
              Original Request
            </span>
            {highlightedQuote && (
              <button
                onClick={() => setHighlightedQuote(null)}
                className="font-mono text-[10px] underline"
              >
                Clear highlight
              </button>
            )}
          </div>
          <div className="max-h-[45vh] overflow-y-auto">{renderHighlightedOriginal()}</div>
          <div className="border-t border-border pt-3 space-y-2">
            <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted block">
              Add Follow-Up Info (Progressive Update)
            </label>
            <textarea
              rows={3}
              value={followUpText}
              onChange={(e) => setFollowUpText(e.target.value)}
              placeholder="Paste new client answers or details..."
              className="w-full border border-border bg-background p-2 text-xs focus:outline-none"
            />
            <button
              type="button"
              onClick={handleProgressiveUpdate}
              disabled={updating || !followUpText.trim()}
              className="w-full neo-btn py-1.5 text-xs font-bold disabled:opacity-50"
              style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
            >
              {updating ? "Updating Brief..." : "Update Brief"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
