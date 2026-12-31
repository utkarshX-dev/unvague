"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Folder, Loader2, X, AlertTriangle, Upload, Sparkles, CheckCircle2, HelpCircle, FileCheck2 } from "lucide-react";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import TypewriterText from "@/components/TypewriterText";
import SpinnerBars from "@/components/SpinnerBars";
import { useBriefStore } from "@/stores/briefStore";
import { useAuthStore } from "@/stores/authStore";

const SAMPLE_REQUEST = `Hi team, we need a modern e-commerce website for our handmade candle brand (around 20 products) launched quickly. Customers should be able to browse by scent, pay by card, and we need a simple way to manage inventory ourselves. It should look professional, be fast on mobile, and integrate with our existing shipping provider. Let us know what you need to get started ASAP!`;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

function NewBriefContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const autoRanRef = useRef(false);
  const { user } = useAuthStore();
  const { originalRequest, projects, setOriginalRequest, saveProject } = useBriefStore();
  const [projectName, setProjectName] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/brief/extract-pdf`, { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail || "Failed to extract PDF.");
      }
      const data = await res.json();
      setText(data.text);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "PDF upload failed.");
    } finally {
      setUploadingPdf(false);
    }
  };

  useEffect(() => {
    if (!user) {
      router.replace("/login");
    }
  }, [user, router]);

  useEffect(() => {
    const promptParam = searchParams.get("prompt");
    const autorun = searchParams.get("autorun");
    if (user && promptParam && autorun === "1" && !autoRanRef.current) {
      autoRanRef.current = true;
      setText(promptParam);
      handleAnalyze(promptParam);
    }
  }, [user, searchParams]);

  if (!user) return null;

  const handleAnalyze = async (overrideText?: string) => {
    const trimmed = (overrideText ?? text).trim();
    if (trimmed.length < 10) {
      setError("Please paste a client request (at least 10 characters) before analyzing.");
      return;
    }

    setLoading(true);
    setError(null);
    setOriginalRequest(trimmed);

    try {
      const res = await fetch(`${API_BASE}/brief/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_text: trimmed }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail?.message || err?.detail || `Analysis failed (${res.status})`);
      }

      const data = await res.json();
      saveProject(projectName, trimmed, data);
      router.push("/analysis");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to analyze request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceShell>
      <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-background text-foreground">
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12 space-y-8">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center font-mono text-xs sm:text-sm font-bold uppercase tracking-widest">
              <span
                className="px-3 py-1 border border-border"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                Input Workspace
              </span>
            </div>
            {projects.length > 0 && (
              <Link
                href="/projects"
                className="neo-btn bg-surface px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Folder className="w-3.5 h-3.5" />
                Previous Projects ({projects.length})
              </Link>
            )}
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl font-black tracking-tight">
            Let&rsquo;s make this brief-ready.
          </h1>
          <p className="text-sm sm:text-base text-muted max-w-2xl">
            Paste the original client request. We&rsquo;ll identify what is clear, what is vague and
            what still needs an answer.
          </p>
        </div>

        {loading ? (
          <div className="py-20 text-center space-y-5">
            <SpinnerBars className="mx-auto" />
            <h2 className="font-heading text-3xl sm:text-5xl font-black tracking-tight">
              <TypewriterText loop={true} speed={55}>
                Reading between the lines...
              </TypewriterText>
            </h2>
            <p className="text-base sm:text-lg text-muted max-w-xl mx-auto">
              Separating explicit requirements from assumptions and unanswered decisions.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Input Card */}
            <div className="lg:col-span-8 rounded-2xl border border-border bg-surface p-6 space-y-5">
              <div className="space-y-2">
                <div>
                  <label className="block text-sm font-bold text-foreground">
                    Project name
                  </label>
                  <span className="text-xs text-muted">Optional</span>
                </div>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Lumina E-Commerce"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-sm font-bold text-foreground">
                    Client request
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setProjectName("Lumina Candle Store");
                      setText(SAMPLE_REQUEST);
                      setError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] text-xs font-bold inline-flex items-center gap-1 transition-all hover:bg-white/15"
                    style={{ color: "var(--color-primary)" }}
                  >
                    Try a sample request <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setError(null);
                  }}
                  placeholder="Paste the original client message here..."
                  className="w-full rounded-xl border border-border bg-background p-4 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 resize-y"
                />
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>{text.length} characters</span>
                  <button
                    type="button"
                    onClick={() => setText("")}
                    className="font-semibold text-muted hover:text-foreground transition-colors"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-border bg-missing p-3 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <label className="block rounded-xl border border-dashed border-border bg-background/50 p-6 text-center cursor-pointer hover:bg-elevated/40 transition-colors">
                <input type="file" accept=".pdf,application/pdf" onChange={handlePdfUpload} className="hidden" />
                <div
                  className="w-10 h-10 rounded-xl mx-auto mb-3 flex items-center justify-center bg-elevated border border-border"
                  style={{ color: "var(--color-primary)" }}
                >
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-sm font-bold text-foreground">
                  {uploadingPdf ? "Reading PDF..." : "Upload a client PDF"}
                </div>
                <div className="text-xs text-muted mt-1">
                  Drag and drop a PDF, or browse files
                </div>
              </label>

              <button
                type="button"
                onClick={() => handleAnalyze()}
                disabled={loading}
                className="w-full rounded-xl py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-50"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                Analyze request <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Right Info Card: Brief Preview */}
            <div className="lg:col-span-4 rounded-2xl border border-border bg-surface p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" style={{ color: "var(--color-primary)" }} />
                  <span className="font-heading text-sm font-bold text-foreground">
                    Brief preview
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full border border-border bg-elevated text-[11px] font-semibold text-muted">
                  Example
                </span>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-border bg-background/60 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Confirmed requirements</span>
                  </div>
                  <div className="text-xs text-muted space-y-1 pl-6">
                    <div>Modern e-commerce website</div>
                    <div>Online shopping functionality</div>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Needs clarification</span>
                  </div>
                  <div className="text-xs text-muted space-y-1 pl-6">
                    <div>What does &ldquo;quickly&rdquo; mean?</div>
                    <div>Which payment methods?</div>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <FileCheck2 className="w-4 h-4 text-muted shrink-0" />
                    <span>Editable brief</span>
                  </div>
                  <div className="text-xs text-muted pl-6">
                    Structured requirements and client questions.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-border px-6 py-4 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
          <span>Don&rsquo;t build on assumptions.</span>
          <span>UNVAGUE / AI-Powered Scoping</span>
        </div>
      </footer>
      </div>
    </WorkspaceShell>
  );
}

export default function NewBriefPage() {
  return (
    <Suspense fallback={null}>
      <NewBriefContent />
    </Suspense>
  );
}
