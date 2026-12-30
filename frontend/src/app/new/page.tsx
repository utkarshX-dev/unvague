"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Folder, Loader2, X, AlertTriangle, Upload } from "lucide-react";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { useBriefStore } from "@/stores/briefStore";
import { useAuthStore } from "@/stores/authStore";

const SAMPLE_REQUEST = `Hi team, we need a modern e-commerce website for our handmade candle brand (around 20 products) launched quickly. Customers should be able to browse by scent, pay by card, and we need a simple way to manage inventory ourselves. It should look professional, be fast on mobile, and integrate with our existing shipping provider. Let us know what you need to get started ASAP!`;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function NewBriefPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { originalRequest, projects, setOriginalRequest, saveProject } = useBriefStore();
  const [projectName, setProjectName] = useState("");
  const [text, setText] = useState(originalRequest || "");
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

  if (!user) return null;

  const handleAnalyze = async () => {
    const trimmed = text.trim();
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
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest">
              <span
                className="px-2 py-0.5 border border-border"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                01
              </span>
              <span className="text-muted">Input Workspace</span>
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
          <div className="neo-card p-12 text-center space-y-4">
            <Loader2 className="w-8 h-8 animate-spin mx-auto" />
            <h2 className="font-heading text-2xl font-black">Reading between the lines.</h2>
            <p className="text-sm text-muted max-w-md mx-auto">
              We&rsquo;re separating explicit requirements from assumptions and unanswered decisions.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Input Card */}
            <div className="lg:col-span-8 neo-card">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase tracking-wider">
                  Client Request
                </span>
                <div className="flex items-center gap-2">
                  <label className="neo-btn bg-surface px-3 py-1 text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingPdf ? "Reading PDF..." : "Upload PDF"}
                    <input type="file" accept=".pdf,application/pdf" onChange={handlePdfUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setText(SAMPLE_REQUEST);
                      setError(null);
                    }}
                    className="neo-btn bg-surface px-3 py-1 text-xs font-bold inline-flex items-center gap-1"
                  >
                    Use sample request <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
                    Project Name
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g., Lumina Candle E-Commerce (leave blank to auto-name)"
                    className="w-full border-2 border-border bg-surface px-3.5 py-2 text-sm focus:outline-none"
                  />
                </div>

                <textarea
                  rows={9}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setError(null);
                  }}
                  placeholder="Example: I need a modern e-commerce website quickly. It should look professional and support online shopping..."
                  className="w-full border-2 border-border bg-surface p-4 text-sm focus:outline-none resize-y"
                />

                <div className="flex items-center justify-between font-mono text-xs text-muted">
                  <span>{text.length} characters</span>
                  <button
                    type="button"
                    onClick={() => setText("")}
                    className="inline-flex items-center gap-1 font-bold text-foreground hover:underline"
                  >
                    <X className="w-3.5 h-3.5" /> Clear
                  </button>
                </div>

                {error && (
                  <div className="border-2 border-border bg-missing p-3 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <div className="px-5 py-4 border-t border-border flex flex-wrap items-center justify-between gap-4">
                <span className="font-mono text-xs text-muted">
                  Original wording is preserved.
                </span>
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={loading}
                  className="neo-btn px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2"
                  style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
                >
                  Analyze my request <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Info Card */}
            <div className="lg:col-span-4 neo-card overflow-hidden">
              <div
                className="p-5 border-b-2 border-border space-y-1"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest">
                  After You Analyze
                </div>
                <h2 className="font-heading text-xl font-black">What happens next?</h2>
              </div>
              <div className="divide-y divide-border text-sm">
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-muted mt-0.5">01</span>
                  <span className="font-medium">Identify explicitly stated requirements.</span>
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-muted mt-0.5">02</span>
                  <span className="font-medium">Highlight vague language and missing details.</span>
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-muted mt-0.5">03</span>
                  <span className="font-medium">Create an editable draft brief.</span>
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
