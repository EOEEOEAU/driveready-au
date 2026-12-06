"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title?: string;
  children: React.ReactNode;
  dismissible?: boolean;
  borderAccent?: "default" | "danger" | "yellow" | "green" | "blue";
}

const ACCENT_MAP = {
  default: "border-slate-700",
  danger: "border-pplate shadow-glowRed",
  yellow: "border-lplate shadow-glowYellow",
  green: "border-highway shadow-glowGreen",
  blue: "border-regulatory shadow-glowBlue",
};

export function Modal({
  open,
  onClose,
  title,
  children,
  dismissible = true,
  borderAccent = "default",
}: ModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => {
            if (dismissible && onClose) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border-2 bg-road-card p-6 text-slate-100 ${ACCENT_MAP[borderAccent]}`}
          >
            {(title || (dismissible && onClose)) && (
              <div className="mb-4 flex items-center justify-between gap-4">
                {title && (
                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    {title}
                  </h2>
                )}
                {dismissible && onClose && (
                  <button
                    onClick={onClose}
                    aria-label="Close modal"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
