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
import { WorkspaceShell } from "@/components/WorkspaceShell";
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

type EditingItem =
  | { kind: "confirmed" | "unclear" | "missing" | "deliverable" | "question"; id: string };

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
    updateUnclear,
    updateMissing,
    updateDeliverable,
    updateQuestion,
  } = useBriefStore();

  useEffect(() => {
    if (!user) {
      router.replace("/login");
    }
  }, [user, router]);

  const [section, setSection] = useState<SectionId>("overview");
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<EditingItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editExtra, setEditExtra] = useState("");
  const [followUpText, setFollowUpText] = useState("");
  const [updating, setUpdating] = useState(false);
  const [revision, setRevision] = useState(1);
  const [updateBanner, setUpdateBanner] = useState<string | null>(null);
  const { setOriginalRequest, setAnalysis } = useBriefStore();

  const beginEdit = (
    item: EditingItem,
    title: string,
    description: string,
    extra = ""
  ) => {
    setEditingItem(item);
    setEditTitle(title);
    setEditDesc(description);
    setEditExtra(extra);
  };

  const saveEdit = () => {
    if (!editingItem) return;
    switch (editingItem.kind) {
      case "confirmed":
        updateConfirmed(editingItem.id, editTitle, editDesc);
        break;
      case "unclear":
        updateUnclear(editingItem.id, editTitle, editDesc, editExtra);
        break;
      case "missing":
        updateMissing(editingItem.id, editTitle, editDesc, editExtra);
        break;
      case "deliverable":
        updateDeliverable(editingItem.id, editTitle, editDesc);
        break;
      case "question":
        updateQuestion(editingItem.id, editTitle, editDesc);
        break;
    }
    setEditingItem(null);
  };

  const renderEditForm = () => {
    if (!editingItem) return null;
    const labels = {
      confirmed: ["Requirement title", "Description", null],
      unclear: ["Source phrase", "Why it is unclear", "Question to ask"],
      missing: ["Missing decision", "Why it matters", "Question to ask"],
      deliverable: ["Deliverable", "Description", null],
      question: ["Client question", "Why it matters", null],
    }[editingItem.kind];
    const extraLabel = editingItem.kind === "question" ? null : labels[2];

    return (
      <div className="space-y-2 rounded-lg border border-border bg-background p-3" onClick={(e) => e.stopPropagation()}>
        <label className="block space-y-1 text-xs font-bold">
          <span className="text-muted">{labels[0]}</span>
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="w-full border border-border bg-surface px-2.5 py-2 text-sm"
          />
        </label>
        <label className="block space-y-1 text-xs font-bold">
          <span className="text-muted">{labels[1]}</span>
          <textarea
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            rows={2}
            className="w-full border border-border bg-surface px-2.5 py-2 text-sm"
          />
        </label>
        {extraLabel && (
          <label className="block space-y-1 text-xs font-bold">
            <span className="text-muted">{extraLabel}</span>
            <textarea
              value={editExtra}
              onChange={(e) => setEditExtra(e.target.value)}
              rows={2}
              className="w-full border border-border bg-surface px-2.5 py-2 text-sm"
            />
          </label>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={saveEdit}
            className="neo-btn px-3 py-1.5 text-xs font-bold"
            style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
          >
            Save edits
          </button>
          <button
            type="button"
            onClick={() => setEditingItem(null)}
            className="neo-btn bg-surface px-3 py-1.5 text-xs font-bold"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  };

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
      <WorkspaceShell>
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
      </WorkspaceShell>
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
  const unresolvedCount = analysis.unclear.length + analysis.missing.length;
  const openQuestionCount = analysis.questions.filter((question) => !question.resolved).length;

  return (
    <WorkspaceShell>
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

          {section === "overview" && (
            <div className="neo-card p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                  Before you build
                </div>
                <p className="text-sm font-semibold">
                  {unresolvedCount === 0
                    ? "No unclear or missing decisions are currently flagged."
                    : `${unresolvedCount} decision${unresolvedCount === 1 ? "" : "s"} still need review.`}
                  {openQuestionCount > 0 && ` ${openQuestionCount} client question${openQuestionCount === 1 ? "" : "s"} remain open.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection(openQuestionCount > 0 ? "questions" : "missing")}
                className="neo-btn px-3 py-2 text-xs font-bold"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                {openQuestionCount > 0 ? "Review client questions" : "Review open decisions"}
              </button>
            </div>
          )}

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
                      {c.edited && (
                        <span className="font-mono text-[9px] font-bold uppercase text-muted">Manual edit</span>
                      )}
                      <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-confirmed">
                        Confirmed
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          beginEdit({ kind: "confirmed", id: c.id }, c.title, c.description);
                        }}
                        className="p-1 border border-border hover:bg-elevated"
                        aria-label={`Edit ${c.title}`}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {editingItem?.kind === "confirmed" && editingItem.id === c.id ? (
                    renderEditForm()
                  ) : (
                    <p className="text-sm">{c.description}</p>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHighlightedQuote(c.evidence);
                    }}
                    className="w-full border-l-2 border-border pl-3 text-left font-mono text-[11px] text-muted hover:text-foreground"
                  >
                    Evidence: &ldquo;{c.evidence}&rdquo;
                  </button>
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
                    <div className="flex items-center gap-2">
                      {u.edited && (
                        <span className="font-mono text-[9px] font-bold uppercase text-muted">Manual edit</span>
                      )}
                      <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-unclear">
                        Unclear
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          beginEdit({ kind: "unclear", id: u.id }, u.phrase, u.explanation, u.clarification_needed);
                        }}
                        className="p-1 border border-border hover:bg-elevated"
                        aria-label={`Edit unclear item ${u.phrase}`}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {editingItem?.kind === "unclear" && editingItem.id === u.id ? (
                    renderEditForm()
                  ) : (
                    <>
                      <p className="text-sm">{u.explanation}</p>
                      <p className="text-xs font-bold">Needs clarification: {u.clarification_needed}</p>
                    </>
                  )}
                  {u.evidence && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHighlightedQuote(u.evidence);
                      }}
                      className="w-full border-l-2 border-border pl-3 text-left font-mono text-[11px] text-muted hover:text-foreground"
                    >
                      Source phrase: &ldquo;{u.evidence}&rdquo;
                    </button>
                  )}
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
                    <div className="flex items-center gap-2">
                      {m.edited && (
                        <span className="font-mono text-[9px] font-bold uppercase text-muted">Manual edit</span>
                      )}
                      <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-missing">
                        Missing • To Be Confirmed
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          beginEdit({ kind: "missing", id: m.id }, m.title, m.reason, m.clarification_needed)
                        }
                        className="p-1 border border-border hover:bg-elevated"
                        aria-label={`Edit missing decision ${m.title}`}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {editingItem?.kind === "missing" && editingItem.id === m.id ? (
                    renderEditForm()
                  ) : (
                    <>
                      <p className="text-sm">{m.reason}</p>
                      {m.clarification_needed && (
                        <p className="text-xs font-bold">Question to ask: {m.clarification_needed}</p>
                      )}
                      <p className="font-mono text-[10px] uppercase tracking-wide text-muted">
                        Not stated in the original request · needs client confirmation
                      </p>
                    </>
                  )}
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
                  <div key={d.id} className="p-4 space-y-3 hover:bg-elevated/40">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleDeliverable(d.id)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                        aria-label={`${d.completed ? "Mark incomplete" : "Mark complete"}: ${d.title}`}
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
                      {d.edited && (
                        <span className="font-mono text-[9px] font-bold uppercase text-muted">Manual edit</span>
                      )}
                      <button
                        type="button"
                        onClick={() => beginEdit({ kind: "deliverable", id: d.id }, d.title, d.description)}
                        className="p-1 border border-border hover:bg-elevated"
                        aria-label={`Edit deliverable ${d.title}`}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                    {editingItem?.kind === "deliverable" && editingItem.id === d.id && renderEditForm()}
                  </div>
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
                      {q.edited && (
                        <span className="font-mono text-[9px] font-bold uppercase text-muted">Manual edit</span>
                      )}
                      <button
                        type="button"
                        onClick={() => beginEdit({ kind: "question", id: q.id }, q.question, q.reason)}
                        className="p-1 border border-border hover:bg-elevated"
                        aria-label={`Edit client question ${idx + 1}`}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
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
                  {editingItem?.kind === "question" && editingItem.id === q.id ? (
                    renderEditForm()
                  ) : (
                    <>
                      <p className={`text-sm font-bold ${q.resolved ? "line-through text-muted" : ""}`}>
                        {q.question}
                      </p>
                      <p className="text-xs text-muted">{q.reason}</p>
                    </>
                  )}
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
    </WorkspaceShell>
  );
}
