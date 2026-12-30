"use client";

import Link from "next/link";
import { ArrowUpRight, ArrowDown } from "lucide-react";
import { motion } from "framer-motion";
import { BriefHeader } from "@/components/BriefHeader";
import { Footer } from "@/components/Footer";
import { Spotlight } from "@/components/aceternity/Spotlight";
import { BackgroundBeams } from "@/components/aceternity/BackgroundBeams";
import { FlipWords } from "@/components/aceternity/FlipWords";
import { TiltedCard } from "@/components/aceternity/TiltedCard";

export default function LandingPage() {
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
            AI-Powered Project Brief Intelligence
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
              href="/new"
              className="neo-btn px-6 py-3.5 text-sm font-bold inline-flex items-center gap-2"
              style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
            >
              Start a brief <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Scope Preview Card */}
        <TiltedCard className="lg:col-span-5 neo-card overflow-hidden">
          <div
            className="px-4 py-2.5 border-b-2 border-border flex items-center justify-between font-mono text-[11px] font-bold uppercase"
            style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
          >
            <span>UNVAGUE / SCOPE PREVIEW</span>
            <span>EXAMPLE 01</span>
          </div>
          <div className="p-4 space-y-4">
            <div className="border-2 border-border p-3 bg-background space-y-1">
              <div className="font-mono text-[10px] font-bold uppercase text-muted">
                Original Client Request
              </div>
              <p className="text-sm font-medium">
                &ldquo;&hellip;about 20 products, card payments, and a way to manage inventory
                ourselves.&rdquo;
              </p>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-muted">
              <ArrowDown className="w-3 h-3" /> After Analysis
            </div>

            <div className="border-2 border-border">
              <div className="px-3 py-2 border-b border-border flex items-center justify-between font-mono text-[10px] font-bold uppercase bg-elevated">
                <span>Scope Check</span>
                <span>Candle Store</span>
              </div>
              <div className="divide-y divide-border text-xs">
                <div className="px-3 py-2.5 flex items-center justify-between">
                  <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-confirmed text-foreground">
                    Confirmed
                  </span>
                  <span className="font-bold">Card payments</span>
                </div>
                <div className="px-3 py-2.5 flex items-center justify-between">
                  <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-unclear text-foreground">
                    Unclear
                  </span>
                  <span className="font-bold">&ldquo;Launch quickly&rdquo;</span>
                </div>
                <div className="px-3 py-2.5 flex items-center justify-between">
                  <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-border bg-missing text-foreground">
                    Missing
                  </span>
                  <span className="font-bold">Budget range</span>
                </div>
              </div>
            </div>
          </div>
        </TiltedCard>
        </div>
      </section>

      {/* Dark Ticker Bar */}
      <div className="bg-surface text-foreground py-3.5 px-6 border-y-2 border-border">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] font-bold uppercase tracking-widest">
          <span>01 Original Wording Preserved</span>
          <span>02 Findings Backed By Evidence</span>
          <span>03 A Draft You Can Edit</span>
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
          <div className="font-mono text-xs font-bold uppercase tracking-widest text-muted">
            01 / How It Works
          </div>
          <h2 className="font-heading text-4xl font-black tracking-tight">
            From client message to build-ready brief.
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <div className="neo-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-heading text-3xl font-black">01</span>
              <span className="font-mono text-[11px] font-bold uppercase text-muted">Input</span>
            </div>
            <h3 className="font-heading text-xl font-bold">Paste the request</h3>
            <p className="text-sm text-muted leading-relaxed">
              Start with the client&rsquo;s original wording. No intake form, budget field, or
              project type to choose first.
            </p>
          </div>

          <div
            className="neo-card p-6 space-y-4"
            style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
          >
            <div className="flex items-center justify-between">
              <span className="font-heading text-3xl font-black">02</span>
              <span className="font-mono text-[11px] font-bold uppercase">Review</span>
            </div>
            <h3 className="font-heading text-xl font-bold">Review the findings</h3>
            <p className="text-sm leading-relaxed opacity-90">
              See what&rsquo;s confirmed, unclear, or missing. Check the source text and ask the
              most important questions first.
            </p>
          </div>

          <div className="neo-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-heading text-3xl font-black">03</span>
              <span className="font-mono text-[11px] font-bold uppercase text-muted">Progressive</span>
            </div>
            <h3 className="font-heading text-xl font-bold">Update as you learn</h3>
            <p className="text-sm text-muted leading-relaxed">
              Add client answers to the original request and revisit what is now confirmed or still
              unresolved.
            </p>
          </div>

          <div className="neo-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-heading text-3xl font-black">04</span>
              <span className="font-mono text-[11px] font-bold uppercase text-muted">Share</span>
            </div>
            <h3 className="font-heading text-xl font-bold">Finalize the scope</h3>
            <p className="text-sm text-muted leading-relaxed">
              Edit the brief and checklist, copy the client questions, then share a PDF that clearly
              marks open decisions as To be confirmed.
            </p>
          </div>
        </div>
      </motion.section>

      {/* 02 / Source-Based Analysis (Dark Section) */}
      <section className="bg-surface text-foreground py-20 px-6 border-y-2 border-border">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div
              className="font-mono text-xs font-bold uppercase tracking-widest"
              style={{ color: "var(--color-primary)" }}
            >
              02 / Source-Based Analysis
            </div>
            <h2 className="font-heading text-4xl sm:text-5xl font-black tracking-tight leading-tight">
              See what&rsquo;s stated. Ask what isn&rsquo;t.
            </h2>
            <p className="text-sm sm:text-base opacity-80 max-w-md leading-relaxed">
              Keep the client&rsquo;s words in view. When a phrase is vague, turn it into a concrete
              question instead of an assumption.
            </p>
          </div>

          <div className="lg:col-span-6 border-2 border-border bg-surface text-foreground">
            <div
              className="px-4 py-2 border-b-2 border-border flex items-center justify-between font-mono text-[11px] font-bold uppercase"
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
              <div className="border-t border-border pt-3 space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase">
                  <span className="px-2 py-0.5 border border-border bg-unclear">Unclear</span>
                  <span className="text-muted">High Priority</span>
                </div>
                <p className="text-sm font-bold">
                  What date do you need the store live, and what must be ready by then?
                </p>
              </div>
            </div>
          </div>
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
          <div className="font-mono text-xs font-bold uppercase tracking-widest text-muted">
            03 / Core Capabilities
          </div>
          <h2 className="font-heading text-4xl font-black tracking-tight">
            Built for clarity before code.
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              tag: "EVIDENCE",
              title: "Source-Backed",
              desc: "Every confirmed requirement links directly to an exact quote from the client.",
            },
            {
              tag: "PROGRESSIVE",
              title: "Live Revisions",
              desc: "Paste follow-up answers anytime to resolve unclear and missing decisions.",
            },
            {
              tag: "DOCUMENTS",
              title: "PDF & Markdown",
              desc: "Upload client PDFs as input and export branded, watermarked briefs.",
            },
            {
              tag: "QUESTIONS",
              title: "Client-Ready",
              desc: "Prioritized clarification questions ranked by scope, cost, and delivery impact.",
            },
          ].map((item) => (
            <div key={item.tag} className="neo-card p-5 space-y-3">
              <span
                className="inline-block px-2 py-0.5 border border-border font-mono text-[10px] font-bold uppercase"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                {item.tag}
              </span>
              <h3 className="font-heading text-lg font-black">{item.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Final CTA Banner */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="max-w-6xl mx-auto w-full px-6 py-16"
      >
        <div
          className="neo-card p-8 sm:p-10 flex flex-wrap items-center justify-between gap-6"
          style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
        >
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest">
              03 / Start With One Request
            </div>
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
