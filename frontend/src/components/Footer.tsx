"use client";

import Link from "next/link";
import { UnvagueLogo } from "./UnvagueLogo";

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t-2 border-border bg-surface text-foreground mt-auto">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-10 grayscale pointer-events-none"
        aria-hidden="true"
      >
        <source src="/footer-bg.mp4" type="video/mp4" />
      </video>
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="md:col-span-5 space-y-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <UnvagueLogo className="w-9 h-9" />
            <span className="font-heading font-black text-xl tracking-tight">UNVAGUE.</span>
          </Link>
          <p className="text-xs text-muted max-w-sm leading-relaxed">
            Don&rsquo;t build on assumptions. Turn vague client requests into structured,
            evidence-backed project briefs.
          </p>
        </div>

        {/* Product */}
        <div className="md:col-span-2 space-y-3">
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
            Product
          </div>
          <ul className="space-y-2 text-xs font-bold">
            <li>
              <Link href="/" className="hover:underline">
                Overview
              </Link>
            </li>
            <li>
              <Link href="/new" className="hover:underline">
                New Brief
              </Link>
            </li>
            <li>
              <Link href="/analysis" className="hover:underline">
                Analysis Workspace
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:underline">
                Sign In
              </Link>
            </li>
          </ul>
        </div>

        {/* Legal & Privacy */}
        <div className="md:col-span-3 space-y-3">
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
            Legal &amp; Trust
          </div>
          <ul className="space-y-2 text-xs font-bold">
            <li>
              <Link href="/privacy" className="hover:underline">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:underline">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/privacy#ai-ethics" className="hover:underline">
                AI &amp; Evidence Policy
              </Link>
            </li>
          </ul>
        </div>

        {/* Audience */}
        <div className="md:col-span-2 space-y-3">
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
            Built For
          </div>
          <p className="text-xs text-muted leading-relaxed">
            Freelancers, Agencies &amp; Product Teams
          </p>
        </div>
      </div>

      <div className="relative z-10 border-t border-border px-6 py-4 bg-background/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
          <span>&copy; {new Date().getFullYear()} UNVAGUE. All rights reserved.</span>
          <span>Don&rsquo;t build on assumptions.</span>
        </div>
      </div>
    </footer>
  );
}
