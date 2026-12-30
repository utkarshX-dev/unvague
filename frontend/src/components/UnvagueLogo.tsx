import React from "react";

export function UnvagueLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="UNVAGUE Logo"
    >
      <defs>
        <linearGradient id="unvague-u-grad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--color-primary)" />
          <stop offset="100%" stopColor="var(--color-foreground)" />
        </linearGradient>
      </defs>
      {/* Left & Bottom U-Body */}
      <path
        d="M16 14C16 12.8954 16.8954 12 18 12H25C26.1046 12 27 12.8954 27 14V34C27 37.866 30.134 41 34 41C37.866 41 41 37.866 41 34V24L50 18V34C50 42.8366 42.8366 50 34 50H30C22.268 50 16 43.732 16 36V14Z"
        fill="url(#unvague-u-grad)"
        stroke="var(--color-border)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Top-Right Swoosh Wing */}
      <path
        d="M41 18C41 13.5817 44.5817 10 49 10H52C53.1046 10 54 10.8954 54 12C54 16.4183 50.4183 20 46 20H41V18Z"
        fill="var(--color-primary)"
        stroke="var(--color-border)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Orbital Swoosh Ring */}
      <path
        d="M10 38C6.5 41.5 11 47 20 43.5C31 39.2 45 27.5 54 18.5C47 28 33 41 21 46.5C11 51 5 45 10 38Z"
        fill="var(--color-primary)"
        stroke="var(--color-border)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
