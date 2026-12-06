"use client";

import React from "react";

export type ButtonVariant =
  | "primary"
  | "danger"
  | "success"
  | "info"
  | "secondary"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-lplate text-slate-950 font-bold hover:bg-yellow-300 active:scale-[0.98] shadow-glowYellow border border-yellow-300/60",
  danger:
    "bg-pplate text-white font-bold hover:bg-rose-500 active:scale-[0.98] shadow-glowRed border border-rose-400/50",
  success:
    "bg-highway text-white font-bold hover:bg-green-500 active:scale-[0.98] shadow-glowGreen border border-green-400/50",
  info: "bg-regulatory text-white font-semibold hover:bg-blue-500 active:scale-[0.98] shadow-glowBlue border border-blue-400/40",
  secondary:
    "bg-road-card text-slate-100 font-semibold hover:bg-slate-700 active:scale-[0.98] border border-slate-700",
  ghost:
    "bg-transparent text-slate-300 font-medium hover:bg-slate-800/80 hover:text-white",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-5 py-3.5 text-base rounded-xl gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-lplate/60 disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
