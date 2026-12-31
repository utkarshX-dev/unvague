"use client";

import React, { useEffect, useState } from "react";

interface TypewriterTextProps {
  children: string;
  speed?: number;
  loop?: boolean;
  className?: string;
}

export default function TypewriterText({
  children,
  speed = 50,
  loop = false,
  className = "",
}: TypewriterTextProps) {
  const [displayed, setDisplayed] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (!isDeleting && displayed.length < children.length) {
      timeout = setTimeout(() => {
        setDisplayed(children.slice(0, displayed.length + 1));
      }, speed);
    } else if (loop && !isDeleting && displayed.length === children.length) {
      timeout = setTimeout(() => {
        setIsDeleting(true);
      }, 1200);
    } else if (loop && isDeleting && displayed.length > 0) {
      timeout = setTimeout(() => {
        setDisplayed(children.slice(0, displayed.length - 1));
      }, Math.max(20, speed / 2));
    } else if (loop && isDeleting && displayed.length === 0) {
      setIsDeleting(false);
    }

    return () => clearTimeout(timeout);
  }, [children, displayed, isDeleting, loop, speed]);

  return (
    <span className={className}>
      {displayed}
      <span className="animate-pulse">|</span>
    </span>
  );
}
