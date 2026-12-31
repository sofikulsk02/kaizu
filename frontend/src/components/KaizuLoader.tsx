"use client";

import React from "react";
import { PineBrandSvg } from "./QuietIcons";

interface KaizuLoaderProps {
  className?: string;
}

export const KaizuLoader: React.FC<KaizuLoaderProps> = ({ className = "" }) => {
  return (
    <div
      className={`flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[var(--bg-gradient-top)] to-[var(--bg-gradient-bottom)] ${className}`}
    >
      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-[var(--border-default)]" />
        <div className="absolute inset-0 rounded-full border-2 border-[var(--forest-green)] border-t-[var(--crimson)] border-r-transparent border-b-transparent animate-spin" />
        <PineBrandSvg className="h-5 w-5 text-[var(--forest-green)]" />
      </div>
    </div>
  );
};
