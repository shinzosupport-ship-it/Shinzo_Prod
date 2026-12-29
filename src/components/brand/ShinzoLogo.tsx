"use client";

import React from "react";
import Link from "next/link";

interface ShinzoLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  subtitle?: string;
  href?: string;
  className?: string;
  inverted?: boolean;
}

const SIZE_MAP = {
  sm: { box: 32, title: "text-sm sm:text-base", sub: "text-[8px] sm:text-[9px]" },
  md: { box: 42, title: "text-xl", sub: "text-[10px]" },
  lg: { box: 54, title: "text-2xl", sub: "text-xs" },
};

export function ShinzoIconMark({ size = 40 }: { size?: number }) {
  const gradId = React.useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_6px_14px_rgba(29,50,71,0.22)]"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="64"
          y1="4"
          x2="64"
          y2="124"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1D3247" />
          <stop offset="100%" stopColor="#1D2E3E" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="120" height="120" rx="30" fill={`url(#${gradId})`} />
      <path
        d="M 88 38 L 52 38 A 13 13 0 0 0 52 64 L 76 64 A 13 13 0 0 1 76 90 L 40 90"
        stroke="#FFFFFF"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function ShinzoLogo({
  size = "md",
  showSubtitle = true,
  subtitle = "Doorstep Auto Cleaning",
  href = "/",
  className = "",
  inverted = false,
}: ShinzoLogoProps) {
  const dims = SIZE_MAP[size];

  const inner = (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 group ${className}`}>
      <span className="transition-transform duration-300 group-hover:scale-105">
        <ShinzoIconMark size={dims.box} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-[0.18em] ${
            inverted ? "text-white" : "text-[#0F1C2A]"
          } ${dims.title}`}
        >
          SHINZO
        </span>
        {showSubtitle && (
          <span
            className={`mt-1 font-medium tracking-[0.04em] min-[375px]:tracking-[0.08em] sm:tracking-[0.16em] uppercase whitespace-nowrap ${
              inverted ? "text-[#94B8D8]" : "text-slate-500"
            } text-[7.5px] min-[375px]:text-[8px] sm:text-[9px] ${
              size === "lg" ? "!text-xs" : size === "md" ? "!text-[10px]" : ""
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} aria-label="SHINZO Home">
      {inner}
    </Link>
  );
}
