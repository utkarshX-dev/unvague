"use client";

import React, { useEffect, useRef } from "react";
import { useThemeStore } from "@/stores/themeStore";
import "./Snowfall.css";

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  driftPhase: number;
  driftSpeed: number;
}

export default function Snowfall() {
  const containerRef = useRef<HTMLDivElement>(null);
  const snowEnabled = useThemeStore((s) => s.snowEnabled);

  useEffect(() => {
    if (!snowEnabled) return;
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const count = 65;
    const width = window.innerWidth;
    const height = window.innerHeight;

    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0,
      vy: Math.random() * 0.7 + 0.45,
      size: Math.random() * 2 + 1.5, // smaller: 1.5px - 3.5px
      opacity: Math.random() * 0.55 + 0.25,
      driftPhase: Math.random() * Math.PI * 2,
      driftSpeed: Math.random() * 0.015 + 0.008,
    }));

    const els: HTMLSpanElement[] = flakes.map((f) => {
      const span = document.createElement("span");
      span.className = "snowflake";
      span.style.width = `${f.size}px`;
      span.style.height = `${f.size}px`;
      span.style.opacity = `${f.opacity}`;
      container.appendChild(span);
      return span;
    });

    const mouse = { x: -9999, y: -9999 };
    const onMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onMouseLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseleave", onMouseLeave);

    let rafId = 0;
    const radius = 110;

    const tick = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.driftPhase += f.driftSpeed;
        const sway = Math.sin(f.driftPhase) * 0.35;

        // Repel from mouse cursor
        const dx = f.x - mouse.x;
        const dy = f.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < radius) {
          const force = (1 - dist / radius) * 2.2;
          f.vx += (dx / dist) * force;
          f.vy += (dy / dist) * force * 0.4;
        }

        // Dampen velocity back to gentle fall
        f.vx *= 0.92;
        f.vy = f.vy * 0.96 + (Math.random() * 0.02 + 0.025);
        if (f.vy < 0.35) f.vy = 0.45;
        if (f.vy > 2.2) f.vy = 2.2;

        f.x += f.vx + sway;
        f.y += f.vy;

        if (f.y > h + 10) {
          f.y = -10;
          f.x = Math.random() * w;
          f.vx = 0;
        }
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;

        els[i].style.transform = `translate3d(${f.x}px, ${f.y}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
      els.forEach((el) => el.remove());
    };
  }, [snowEnabled]);

  if (!snowEnabled) return null;

  return <div ref={containerRef} className="snowfall" aria-hidden="true" />;
}
