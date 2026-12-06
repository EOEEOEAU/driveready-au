"use client";

import React from "react";
import { motion } from "framer-motion";

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function ProgressRing({
  percentage,
  size = 168,
  strokeWidth = 14,
  label,
  sublabel,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 85 ? "#16A34A" : clamped >= 60 ? "#FACC15" : "#E11D48";

  const badgeClass =
    clamped >= 85
      ? "bg-highway/20 text-green-400 border-green-500/40"
      : clamped >= 60
      ? "bg-lplate/15 text-lplate border-lplate/40"
      : "bg-pplate/20 text-rose-400 border-rose-500/40";

  return (
    <div className="relative inline-flex flex-col items-center justify-center">
      <svg width={size} height={size} className="-rotate-90 drop-shadow-md">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#0F172A"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#334155"
          strokeWidth={strokeWidth}
          strokeOpacity={0.35}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-4xl font-black tracking-tight text-white">
          {clamped}%
        </span>
        {label && (
          <span
            className={`mt-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${badgeClass}`}
          >
            {label}
          </span>
        )}
        {sublabel && (
          <span className="mt-0.5 text-[11px] text-slate-400">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
