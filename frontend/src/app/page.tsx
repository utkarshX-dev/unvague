"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useAuthStore } from "@/stores/authStore";
import { ArrowUpRight, MoreHorizontal, Paperclip, ArrowRight, User, Quote, History, FileText, MessageSquareQuote } from "lucide-react";
import { motion } from "framer-motion";
import { BriefHeader } from "@/components/BriefHeader";
import { Footer } from "@/components/Footer";
import { UnvagueLogo } from "@/components/UnvagueLogo";
import { HowItWorksCards } from "@/components/HowItWorksCards";
import { Spotlight } from "@/components/aceternity/Spotlight";
import { BackgroundBeams } from "@/components/aceternity/BackgroundBeams";
import { FlipWords } from "@/components/aceternity/FlipWords";
import { TiltedCard } from "@/components/aceternity/TiltedCard";

export default function LandingPage() {
  const tickerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, hydrated } = useAuthStore();
  const [heroPrompt, setHeroPrompt] = useState("");

  const handleHeroSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = heroPrompt.trim();
    if (hydrated && !user) {
      router.push("/login");
      return;
    }
    if (trimmed) {
      router.push(`/new?prompt=${encodeURIComponent(trimmed)}&autorun=1`);
    } else {
      router.push("/projects");
    }
  };

  useEffect(() => {
    const el = tickerRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      gsap.to(el, {
        xPercent: -50,
        duration: 22,
        ease: "none",
        repeat: -1,
      });
    }, tickerRef);

    return () => ctx.revert();
  }, []);

  const tickerItems = [
    "Original Wording Preserved",
    "Findings Backed By Evidence",
    "A Draft You Can Edit",
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <BriefHeader />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <Spotlight />
        <BackgroundBeams />
        <div className="relative z-10 max-w-6xl mx-auto w-full px-6 py-16 md:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div
              className="inline-block border-2 border-border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest"
              style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
            >
              Clarity Before the Build
            </div>
            <h1 className="font-heading text-5xl sm:text-7xl font-black tracking-tight leading-[0.95]">
              Don&rsquo;t build on{" "}
              <FlipWords words={["assumptions.", "guesswork.", "vague briefs."]} />
            </h1>
            <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
              Turn a vague client message into a project brief you can actually work from. See
              what&rsquo;s clear, what needs a question, and what&rsquo;s missing.
            </p>
            <div className="pt-2">
              <Link
                href="/projects"
                className="neo-btn px-6 py-3.5 text-sm font-bold inline-flex items-center gap-2"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                Start a brief <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Scope Preview Card (Chat Assistant) */}
          <TiltedCard className="lg:col-span-5 neo-card overflow-hidden flex flex-col">
            {/* Chat Header */}
            <div className="px-4 py-3.5 border-b-2 border-border flex items-center justify-between bg-elevated">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full border-2 border-border bg-background flex items-center justify-center shrink-0">
                  <UnvagueLogo className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-heading text-sm font-black tracking-tight leading-none">
                    UNVAGUE
                  </div>
                  <div className="text-[11px] text-muted mt-1 leading-none">
                    Your project clarity assistant
                  </div>
                </div>
              </div>
              <MoreHorizontal className="w-4 h-4 text-muted" />
            </div>

            {/* Chat Messages */}
            <div className="p-4 space-y-3.5 bg-background">
              {/* User Message */}
              <div className="flex items-end justify-end gap-2">
                <div
                  className="max-w-[80%] px-3.5 py-2.5 rounded-2xl rounded-br-sm border-2 border-border text-xs font-medium leading-relaxed"
                  style={{
                    backgroundColor: "var(--color-primary)",
                    color: "var(--color-on-primary)",
                  }}
                >
                  Need a candle store: 20 products, card payments. Launch quickly!
                </div>
                <div className="w-7 h-7 rounded-full border-2 border-border bg-elevated flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5 text-muted" />
                </div>
              </div>

              {/* Assistant Message 1 */}
              <div className="flex items-start gap-2">
                <div className="w-7 h-7 rounded-full border-2 border-border bg-elevated flex items-center justify-center shrink-0">
                  <UnvagueLogo className="w-4 h-4" />
                </div>
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm border-2 border-border bg-elevated text-xs text-foreground space-y-1">
                  <div className="font-mono text-[10px] font-bold uppercase text-muted">
                    Scope Breakdown
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase border border-border bg-confirmed text-foreground">
                      Confirmed
                    </span>
                    <span>20 products, card payments</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase border border-border bg-unclear text-foreground">
                      Unclear
                    </span>
                    <span>&ldquo;Launch quickly&rdquo; (no date)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase border border-border bg-missing text-foreground">
                      Missing
                    </span>
                    <span>Budget, inventory owner</span>
                  </div>
                </div>
              </div>

              {/* Assistant Message 2 */}
              <div className="flex items-start gap-2">
                <div className="w-7 h-7 rounded-full border-2 border-border bg-elevated flex items-center justify-center shrink-0">
                  <UnvagueLogo className="w-4 h-4" />
                </div>
                <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm border-2 border-border bg-elevated text-xs font-medium text-foreground">
                  Draft brief &amp; 3 client questions ready to review.
                </div>
              </div>

              {/* Input Bar */}
              <form onSubmit={handleHeroSubmit} className="pt-2">
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-full border-2 border-border bg-elevated">
                  <div className="flex items-center gap-2 text-muted flex-1 min-w-0">
                    <Paperclip className="w-3.5 h-3.5 shrink-0" />
                    <input
                      type="text"
                      value={heroPrompt}
                      onChange={(e) => setHeroPrompt(e.target.value)}
                      placeholder="Type your message..."
                      className="w-full bg-transparent text-xs text-foreground placeholder:text-muted focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    aria-label="Start a brief"
                    className="w-7 h-7 rounded-full border-2 border-border flex items-center justify-center shrink-0 transition-transform hover:scale-105"
                    style={{
                      backgroundColor: "var(--color-primary)",
                      color: "var(--color-on-primary)",
                    }}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </TiltedCard>
        </div>
      </section>

      {/* Smooth GSAP Ticker Bar */}
      <div className="bg-surface text-foreground py-3.5 border-y-2 border-border overflow-hidden">
        <div
          ref={tickerRef}
          className="flex w-max items-center font-mono text-[11px] font-bold uppercase tracking-widest"
        >
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-12 pr-12">
              {tickerItems.map((item) => (
                <span key={`${dup}-${item}`} className="inline-flex items-center gap-3 whitespace-nowrap">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: "var(--color-primary)",
                      boxShadow: "0 0 8px var(--color-primary)",
                    }}
                  />
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 01 / How It Works */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="max-w-6xl mx-auto w-full px-6 py-20 space-y-10"
      >
        <div className="space-y-2">
          <div
            className="font-mono text-sm sm:text-base font-bold uppercase tracking-widest"
            style={{ color: "var(--color-primary)" }}
          >
            How It Works
          </div>
          <h2 className="font-heading text-4xl font-black tracking-tight">
            From client message to build-ready brief.
          </h2>
        </div>

        <HowItWorksCards />
      </motion.section>

      {/* 02 / Source-Based Analysis (Dark Section) */}
      <section className="bg-surface text-foreground py-20 px-6 border-y-2 border-border">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div
              className="font-mono text-sm sm:text-base font-bold uppercase tracking-widest"
              style={{ color: "var(--color-primary)" }}
            >
              Source-Based Analysis
            </div>
            <h2 className="font-heading text-4xl sm:text-5xl font-black tracking-tight leading-tight">
              See what&rsquo;s stated. Ask what isn&rsquo;t.
            </h2>
            <p className="text-sm sm:text-base opacity-80 max-w-md leading-relaxed">
              Keep the client&rsquo;s words in view. When a phrase is vague, turn it into a concrete
              question instead of an assumption.
            </p>
          </div>

          <motion.div
            whileHover={{ y: -8, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="lg:col-span-6 rounded-2xl border border-white/10 bg-slate-900/75 backdrop-blur-xl text-foreground overflow-hidden shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)] hover:border-white/25 transition-colors duration-300"
          >
            <div
              className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between font-mono text-[11px] font-bold uppercase"
              style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
            >
              <span>From The Client Message</span>
              <span>Candle Store</span>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1">
                <div className="font-mono text-[10px] font-bold uppercase text-muted">
                  Original Wording
                </div>
                <div className="font-heading text-xl sm:text-2xl font-black">
                  &ldquo;We&rsquo;re hoping to launch quickly.&rdquo;
                </div>
              </div>
              <div className="border-t border-white/10 pt-3 space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase">
                  <span className="px-2 py-0.5 rounded border border-border bg-unclear">Unclear</span>
                  <span className="text-muted">High Priority</span>
                </div>
                <p className="text-sm font-bold">
                  What date do you need the store live, and what must be ready by then?
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 03 / Core Capabilities */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="max-w-6xl mx-auto w-full px-6 py-20 space-y-10"
      >
        <div className="space-y-2">
          <div
            className="font-mono text-sm sm:text-base font-bold uppercase tracking-widest"
            style={{ color: "var(--color-primary)" }}
          >
            Core Capabilities
          </div>
          <h2 className="font-heading text-4xl font-black tracking-tight">
            Built for clarity before code.
          </h2>
        </div>

        <HowItWorksCards
          cards={[
            {
              tag: "EVIDENCE",
              title: "Source-Backed",
              description:
                "Every confirmed requirement links directly to an exact quote from the client.",
              Icon: Quote,
            },
            {
              tag: "PROGRESSIVE",
              title: "Live Revisions",
              description:
                "Paste follow-up answers anytime to resolve unclear and missing decisions.",
              Icon: History,
            },
            {
              tag: "DOCUMENTS",
              title: "PDF & Markdown",
              description:
                "Upload client PDFs as input and export branded, watermarked briefs.",
              Icon: FileText,
            },
            {
              tag: "QUESTIONS",
              title: "Client-Ready",
              description:
                "Prioritized clarification questions ranked by scope, cost, and delivery impact.",
              Icon: MessageSquareQuote,
            },
          ]}
        />
      </motion.section>

      {/* Final CTA Banner */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="max-w-6xl mx-auto w-full px-6 py-16 space-y-4"
      >
        <div
          className="font-mono text-sm sm:text-base font-bold uppercase tracking-widest"
          style={{ color: "var(--color-primary)" }}
        >
          Start With One Request
        </div>
        <div
          className="neo-card p-8 sm:p-10 flex flex-wrap items-center justify-between gap-6"
          style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
        >
          <div className="space-y-1">
            <h2 className="font-heading text-3xl sm:text-4xl font-black tracking-tight">
              Make your next brief clear.
            </h2>
            <p className="text-sm font-medium opacity-90">
              All you need is the original client message.
            </p>
          </div>
          <Link
            href="/new"
            className="neo-btn bg-surface text-foreground px-6 py-3.5 text-sm font-bold inline-flex items-center gap-2"
          >
            Start a brief <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.section>

      <Footer />
    </div>
  );
}
