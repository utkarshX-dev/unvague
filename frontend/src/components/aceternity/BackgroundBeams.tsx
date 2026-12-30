"use client";

import React from "react";
import { motion } from "framer-motion";

export function BackgroundBeams() {
  const paths = [
    "M-50 100 Q 300 50 700 200 T 1450 120",
    "M-50 220 Q 400 120 800 280 T 1450 240",
    "M-50 340 Q 350 240 750 360 T 1450 350",
  ];

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-25"
      aria-hidden="true"
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 1400 450"
        fill="none"
        preserveAspectRatio="none"
      >
        {paths.map((d, i) => (
          <motion.path
            key={i}
            d={d}
            stroke="var(--color-primary)"
            strokeWidth="1.5"
            strokeDasharray="12 12"
            initial={{ strokeDashoffset: 120, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{
              duration: 1.8 + i * 0.4,
              ease: "easeInOut",
            }}
          />
        ))}
      </svg>
    </div>
  );
}
