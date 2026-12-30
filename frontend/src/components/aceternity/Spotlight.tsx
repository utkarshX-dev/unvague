"use client";

import React from "react";
import { motion } from "framer-motion";

export function Spotlight({ className = "" }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className={`pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full blur-3xl opacity-25 ${className}`}
      style={{
        background:
          "radial-gradient(circle, var(--color-primary) 0%, transparent 70%)",
      }}
      aria-hidden="true"
    />
  );
}
