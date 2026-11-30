import React from "react";
import Image from "next/image";

interface AkhiLogoProps {
  className?: string;
  size?: number;
  variant?: "default" | "light";
  priority?: boolean;
  plainImg?: boolean;
}

/**
 * Renders the official Akhi Poultry Farm rooster-and-leaf brand mark.
 * Uses a warm cream badge on dark surfaces ("light" variant) for contrast,
 * including inside PhotocardCanvas PNG exports.
 */
export function AkhiLogo({
  className = "",
  size = 38,
  variant = "default",
  priority = false,
  plainImg = false,
}: AkhiLogoProps) {
  if (variant === "light") {
    const pad = Math.max(3, Math.round(size * 0.1));
    const radius = Math.max(8, Math.round(size * 0.23));
    const innerSize = size - pad * 2;
    return (
      <span
        className={className}
        aria-hidden="true"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${radius}px`,
          backgroundColor: "#F5F4EF",
          border: "2px solid #D7774A",
          padding: `${pad}px`,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxSizing: "border-box",
        }}
      >
        {plainImg ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/images/akhi-logo-mark.png"
            alt=""
            width={innerSize}
            height={innerSize}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              display: "block",
            }}
          />
        ) : (
          <Image
            src="/images/akhi-logo-mark.png"
            alt=""
            width={innerSize}
            height={innerSize}
            preload={priority ? true : undefined}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              display: "block",
            }}
          />
        )}
      </span>
    );
  }

  if (plainImg) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src="/images/akhi-logo-mark.png"
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        className={`dark:rounded-xl dark:border dark:border-[#D7774A]/60 dark:bg-[#F5F4EF] dark:p-1 ${className}`.trim()}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: "contain",
          display: "block",
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <Image
      src="/images/akhi-logo-mark.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      preload={priority ? true : undefined}
      className={`dark:rounded-xl dark:border dark:border-[#D7774A]/60 dark:bg-[#F5F4EF] dark:p-1 ${className}`.trim()}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        objectFit: "contain",
        display: "block",
        flexShrink: 0,
      }}
    />
  );
}
