"use client";

import React from "react";

export default function SpinnerBars({ className = "" }: { className?: string }) {
  return (
    <>
      <style>{`
        .spinner-bars-bar {
          height: 6px;
          animation: spinner-bars 0.8s ease-in-out infinite;
        }
        @keyframes spinner-bars {
          0%, 100% { height: 6px; }
          50% { height: 24px; }
        }
      `}</style>
      <div
        className={`inline-flex items-end justify-center gap-1.5 h-6 ${className}`}
        style={{ color: "var(--color-primary)" }}
        aria-label="Loading"
      >
        {[0, 0.2, 0.4].map((delay, i) => (
          <span
            key={i}
            className="w-1.5 rounded-sm bg-current spinner-bars-bar"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </div>
    </>
  );
}
