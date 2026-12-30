"use client";

import React from "react";
import { motion } from "framer-motion";

export function BackgroundBeams() {
  const shinyLines = [
    { top: "18%", duration: 3.4, delay: 0 },
    { top: "46%", duration: 4.2, delay: 1.1 },
    { top: "74%", duration: 3.8, delay: 0.6 },
  ];

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {shinyLines.map((line, i) => (
        <motion.div
          key={i}
          style={{
            top: line.top,
            background:
              "linear-gradient(90deg, transparent 0%, var(--color-primary) 50%, transparent 100%)",
            boxShadow: "0 0 12px var(--color-primary)",
          }}
          className="absolute left-0 h-[2px] w-64 opacity-70"
          initial={{ x: "-30%" }}
          animate={{ x: "120vw" }}
          transition={{
            duration: line.duration,
            delay: line.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}
