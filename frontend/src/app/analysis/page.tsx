"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
import { BriefAssistantCard } from "@/components/BriefAssistantCard";
import { useBriefStore } from "@/stores/briefStore";
import { useAuthStore } from "@/stores/authStore";

type SectionId =
  | "overview"
  | "confirmed"
  | "unclear"
  | "missing"
  | "out_of_scope"
  | "deliverables"
  | "questions"
  | "editor"
  | "review";

type EditingItem =
  | { kind: "confirmed" | "unclear" | "missing" | "deliverable" | "question"; id: string };

function AnalysisDashboardContent() {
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
  const searchParams = useSearchParams();

  useEffect(() => {
    const param = searchParams.get("section") as SectionId | null;
    if (param) {
      setSection(param);
    }
  }, [searchParams]);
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

  const handleProgressiveUpdate = async (overrideText?: string) => {
    const textToUse = (overrideText ?? followUpText).trim();
    if (!textToUse || !analysis) return;
    setUpdating(true);
    setUpdateBanner(null);
    const combined = `${originalRequest}\n\n[Follow-up Info]:\n${textToUse}`;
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
      } else {
        setUpdateBanner(`Update failed (${res.status}). Please try again.`);
      }
    } catch (err) {
      console.error("Progressive update failed:", err);
      setUpdateBanner("Could not reach the backend server. Make sure it is running on port 8000.");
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
      `\n## Unclear Wording (${analysis.unclear.length})\n` +
        analysis.unclear.map((item) => `- **${item.phrase}**: ${item.explanation} Ask: ${item.clarification_needed}`).join("\n"),
      `\n## Deliverables (${analysis.deliverables.length})\n` +
        analysis.deliverables.map((d) => `- [${d.completed ? "x" : " "}] **${d.title}**: ${d.description}`).join("\n"),
    ];

    if (analysis.out_of_scope?.length) {
      sections.push(
        `\n## Out of Scope\n` +
          analysis.out_of_scope.map((item) => `- **${item.title}**: ${item.description}`).join("\n")
      );
    }

    if (analysis.missing.length > 0) {
      sections.push(
        `\n## Missing Decisions (${analysis.missing.length} To Be Confirmed)\n` +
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
    { id: "out_of_scope", label: `Out of scope (${analysis.out_of_scope?.length ?? 0})` },
    { id: "deliverables", label: `Deliverables (${analysis.deliverables.length})` },
    { id: "questions", label: `Client Questions (${analysis.questions.length})` },
    { id: "editor", label: "Brief Editor" },
    { id: "review", label: "Final Review" },
  ];
  const unresolvedCount = analysis.unclear.length + analysis.missing.length;
  const openQuestionCount = analysis.questions.filter((question) => !question.resolved).length;
  const questionPriority = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "high":
        return 0;
      case "medium":
        return 1;
      case "low":
        return 2;
      default:
        return 3;
    }
  };
  const sortedQuestions = [...analysis.questions].sort(
    (left, right) => questionPriority(left.priority) - questionPriority(right.priority)
  );
  const priorityQuestions = sortedQuestions.slice(0, 6);
  const laterQuestions = sortedQuestions.slice(6);
  const renderQuestion = (q: (typeof analysis.questions)[number], idx: number) => (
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
            type="button"
            onClick={() => copyText(q.id, q.question)}
            className="p-1 border border-border hover:bg-elevated"
            title="Copy question"
          >
            {copiedId === q.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={() => toggleQuestionResolved(q.id)}
            className={`px-2 py-0.5 text-[10px] font-bold uppercase border border-border ${
              q.resolved ? "bg-confirmed" : "bg-surface"
            }`}
          >
            {q.resolved ? "Resolved" : "Mark Resolved"}
          </button>
          <button
            type="button"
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
  );

  return (
    <WorkspaceShell title={analysis.project_title || "Brief review"}>
      {section === "overview" ? (
        <div className="h-[calc(100vh-4rem)] overflow-hidden flex flex-col w-full p-4 gap-3">
          {updateBanner && (
            <div className="shrink-0 border-2 border-border bg-confirmed px-3 py-2 font-mono text-xs font-bold">
              {updateBanner}
            </div>
          )}

          {/* 3 Clickable Summary Cards on top of chatbot */}
          <div className="shrink-0 grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setSection("confirmed")}
              className="rounded-xl border px-4 py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 border-emerald-500/30 bg-emerald-500/10 hover:border-emerald-400/60 flex items-center justify-between"
            >
              <div className="font-mono text-[10px] font-bold uppercase text-emerald-400">
                Confirmed
              </div>
              <div className="font-heading text-xl font-black text-emerald-300">
                {analysis.confirmed.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection("unclear")}
              className="rounded-xl border px-4 py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 border-amber-500/30 bg-amber-500/10 hover:border-amber-400/60 flex items-center justify-between"
            >
              <div className="font-mono text-[10px] font-bold uppercase text-amber-400">
                Unclear
              </div>
              <div className="font-heading text-xl font-black text-amber-300">
                {analysis.unclear.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection("missing")}
              className="rounded-xl border px-4 py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 border-rose-500/30 bg-rose-500/10 hover:border-rose-400/60 flex items-center justify-between"
            >
              <div className="font-mono text-[10px] font-bold uppercase text-rose-400">
                Missing
              </div>
              <div className="font-heading text-xl font-black text-rose-300">
                {analysis.missing.length}
              </div>
            </button>
          </div>

          <BriefAssistantCard
            className="flex-1 min-h-0"
            analysis={analysis}
            updating={updating}
            onAddClientDetails={async (text) => {
              await handleProgressiveUpdate(text);
            }}
          />
        </div>
      ) : (
      <div className="flex-1 max-w-5xl mx-auto w-full p-6">
        {/* Central Analysis Area */}
        <main className="space-y-6">
          {updateBanner && (
            <div className="border-2 border-border bg-confirmed px-3 py-2 font-mono text-xs font-bold">
              {updateBanner}
            </div>
          )}

          {/* 3 Clickable Summary Cards */}
          <div className="grid grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setSection("confirmed")}
              className={`rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:scale-[1.04] ${
                section === "confirmed"
                  ? "scale-[1.03] border-emerald-400 bg-emerald-500/20 shadow-lg"
                  : "border-emerald-500/30 bg-emerald-500/10 hover:border-emerald-400/60"
              }`}
            >
              <div className="font-mono text-[10px] font-bold uppercase text-emerald-400">
                Confirmed
              </div>
              <div className="font-heading text-3xl font-black text-emerald-300 mt-1">
                {analysis.confirmed.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection("unclear")}
              className={`rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:scale-[1.04] ${
                section === "unclear"
                  ? "scale-[1.03] border-amber-400 bg-amber-500/20 shadow-lg"
                  : "border-amber-500/30 bg-amber-500/10 hover:border-amber-400/60"
              }`}
            >
              <div className="font-mono text-[10px] font-bold uppercase text-amber-400">
                Unclear
              </div>
              <div className="font-heading text-3xl font-black text-amber-300 mt-1">
                {analysis.unclear.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection("missing")}
              className={`rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:scale-[1.04] ${
                section === "missing"
                  ? "scale-[1.03] border-rose-400 bg-rose-500/20 shadow-lg"
                  : "border-rose-500/30 bg-rose-500/10 hover:border-rose-400/60"
              }`}
            >
              <div className="font-mono text-[10px] font-bold uppercase text-rose-400">
                Missing
              </div>
              <div className="font-heading text-3xl font-black text-rose-300 mt-1">
                {analysis.missing.length}
              </div>
            </button>
          </div>

          {/* Confirmed Findings */}
          {section === "confirmed" && (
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
          {section === "unclear" && (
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
          {section === "missing" && (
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

          {section === "out_of_scope" && (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-black uppercase">Out of Scope</h2>
              {(analysis.out_of_scope ?? []).length === 0 ? (
                <p className="neo-card p-4 text-sm text-muted">
                  No explicit exclusions were found in the original request.
                </p>
              ) : (
                analysis.out_of_scope?.map((item) => (
                  <div key={item.id} className="neo-card p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading font-bold text-base">{item.title}</span>
                      <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-elevated">
                        Out of scope
                      </span>
                    </div>
                    <p className="text-sm">{item.description}</p>
                    <p className="border-l-2 border-border pl-3 font-mono text-[11px] text-muted">
                      Source phrase: &ldquo;{item.evidence}&rdquo;
                    </p>
                  </div>
                ))
              )}
            </section>
          )}

          {/* Deliverables Checklist */}
          {section === "deliverables" && (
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
          {section === "questions" && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-black uppercase">
                  Priority Questions
                </h2>
                <button
                  onClick={() => copyText("all-q", priorityQuestions.map((q, i) => `${i + 1}. ${q.question}`).join("\n"))}
                  className="neo-btn bg-surface px-3 py-1 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {copiedId === "all-q" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy questions
                </button>
              </div>
              {priorityQuestions.map(renderQuestion)}
              {laterQuestions.length > 0 && (
                <details className="neo-card p-4">
                  <summary className="cursor-pointer font-heading font-bold">
                    Later ({laterQuestions.length})
                  </summary>
                  <div className="mt-4 space-y-3">
                    {laterQuestions.map((question, index) =>
                      renderQuestion(question, index + priorityQuestions.length)
                    )}
                  </div>
                </details>
              )}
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
                    Copy brief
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

                {analysis.unclear.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-heading text-sm font-black uppercase tracking-wider">
                      Unclear Wording ({analysis.unclear.length})
                    </h4>
                    <ul className="space-y-2">
                      {analysis.unclear.map((item) => (
                        <li key={item.id} className="text-xs leading-relaxed flex items-start gap-2">
                          <span className="px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase border border-border bg-unclear shrink-0">
                            Unclear
                          </span>
                          <span>
                            <strong className="font-bold">{item.phrase}:</strong> {item.explanation} Ask: {item.clarification_needed}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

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

                {(analysis.out_of_scope ?? []).length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-heading text-sm font-black uppercase tracking-wider">
                      Out of Scope
                    </h4>
                    <ul className="space-y-2">
                      {analysis.out_of_scope?.map((item) => (
                        <li key={item.id} className="text-xs leading-relaxed flex items-start gap-2">
                          <span className="px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase border border-border bg-elevated shrink-0">
                            Excluded
                          </span>
                          <span>
                            <strong className="font-bold">{item.title}:</strong> {item.description}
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
      </div>
      )}
    </WorkspaceShell>
  );
}

export default function AnalysisDashboardPage() {
  return (
    <Suspense fallback={null}>
      <AnalysisDashboardContent />
    </Suspense>
  );
}
