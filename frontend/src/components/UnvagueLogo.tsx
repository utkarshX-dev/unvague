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
        <linearGradient id="unvague-left-grad" x1="12" y1="14" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="55%" stopColor="#4338CA" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
        <linearGradient id="unvague-right-grad" x1="22" y1="52" x2="50" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="unvague-doc-grad" x1="28" y1="10" x2="46" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EEF2FF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#C7D2FE" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Document card tucked inside the U */}
      <path
        d="M27 17.5C27 15.8 28.1 14.2 29.7 13.5L40.5 9.2C42.3 8.5 44.2 9.8 44.2 11.8V35.5C44.2 37.3 43 38.9 41.3 39.5L29.8 43.2C28.2 43.7 27 42.5 27 40.9V17.5Z"
        fill="url(#unvague-doc-grad)"
      />

      {/* Document text lines */}
      <path d="M31.5 19.5L39.8 16.8" stroke="#818CF8" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M31.5 25.5L39.8 22.8" stroke="#818CF8" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M31.5 31.5L39.8 28.8" stroke="#818CF8" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.7" />

      {/* Left & bottom fold of the U */}
      <path
        d="M12 19.5C12 17.6 13.1 15.9 14.8 15.1L22.5 11.4C23.8 10.8 25.3 11.7 25.3 13.2V34.5C25.3 40.8 29.2 45.2 34.5 46.2L26.5 53.2C18 51.5 12 44.2 12 34.8V19.5Z"
        fill="url(#unvague-left-grad)"
      />

      {/* Right & bottom curve of the U */}
      <path
        d="M24 52.8C27.2 53.6 30.8 54 34 54C44.5 54 51 46.8 51 35.5V20.5C51 19 49.5 18.1 48.2 18.8L44.2 21V35.2C44.2 41.2 39.8 45.5 33.8 45.5C30.8 45.5 28 44.4 26 42.6L24 52.8Z"
        fill="url(#unvague-right-grad)"
      />

      {/* Top-right 4-point sparkle */}
      <path
        d="M54 6L55.5 10.5L60 12L55.5 13.5L54 18L52.5 13.5L48 12L52.5 10.5L54 6Z"
        fill="#7C3AED"
      />
    </svg>
  );
}
