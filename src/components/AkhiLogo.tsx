import React from "react";

interface AkhiLogoProps {
  className?: string;
  size?: number;
  variant?: "default" | "light";
}

export function AkhiLogo({ className = "", size = 38, variant = "default" }: AkhiLogoProps) {
  const bg = variant === "light" ? "#FFFFFF" : "#065F46";
  const ring = variant === "light" ? "#EA580C" : "#F97316";
  const bird = variant === "light" ? "#065F46" : "#FFFFFF";
  const comb = "#EA580C";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="44" height="44" rx="11" fill={bg} stroke={ring} strokeWidth="2.5" />
      {/* Editorial poultry silhouette + sun/grain arc */}
      <path
        d="M13 33C13 24.5 18.5 18 27 18C29.5 18 31.8 18.7 33.6 20L37 18.5L35 23.2C35.6 25 36 27 36 29.2C36 33.8 32.5 36 27.2 36H17.5C14.7 36 13 34.8 13 33Z"
        fill={bird}
      />
      {/* Comb crest in Poultry Orange */}
      <path
        d="M21 17.5C21 14.5 23.2 12.5 25.5 12.5C26.9 12.5 27.8 13.4 28.4 14.4C29.2 13.3 30.5 12.8 31.8 13.4C33 14 33.5 15.5 32.6 17.4L21 17.5Z"
        fill={comb}
      />
      {/* Eye */}
      <circle cx="30.5" cy="22.5" r="1.5" fill={bg} />
      {/* Subtle rising editorial bar */}
      <rect x="12" y="38.5" width="24" height="2.4" rx="1.2" fill={ring} />
    </svg>
  );
}
