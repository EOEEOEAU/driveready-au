"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";

const SESSION_KEY = "driveready_human_verified_token";

export function isSessionHumanVerified(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.sessionStorage.getItem(SESSION_KEY));
  } catch {
    return false;
  }
}

interface HumanVerificationProps {
  onVerified: (verified: boolean) => void;
}

export function HumanVerification({ onVerified }: HumanVerificationProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragStartMsRef = useRef<number>(0);

  const [verified, setVerified] = useState(false);
  const [loadingChallenge, setLoadingChallenge] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [targetPct, setTargetPct] = useState(72);
  const [sliderPct, setSliderPct] = useState(8);
  const [dragging, setDragging] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);

  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;

  const loadChallenge = useCallback(async () => {
    setLoadingChallenge(true);
    setErrorText(null);
    setSliderPct(8);
    try {
      const res = await fetch("/api/verify-human", { cache: "no-store" });
      const data = (await res.json()) as {
        challengeToken?: string;
        targetPct?: number;
      };
      if (data.challengeToken && typeof data.targetPct === "number") {
        setChallengeToken(data.challengeToken);
        setTargetPct(data.targetPct);
      }
    } catch {
      setErrorText("Could not load security check. Click refresh.");
    } finally {
      setLoadingChallenge(false);
    }
  }, []);

  useEffect(() => {
    if (isSessionHumanVerified()) {
      setVerified(true);
      setLoadingChallenge(false);
      onVerifiedRef.current(true);
      return;
    }
    loadChallenge();
  }, [loadChallenge]);

  const computePctFromClientX = (clientX: number): number => {
    const track = trackRef.current;
    if (!track) return 8;
    const rect = track.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    return Math.max(6, Math.min(94, raw));
  };

  const submitPosition = async (finalPct: number) => {
    if (!challengeToken || submitting || verified) return;
    setSubmitting(true);
    setErrorText(null);
    const dragDurationMs = Math.max(
      0,
      Math.round(performance.now() - dragStartMsRef.current)
    );
    try {
      const res = await fetch("/api/verify-human", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeToken,
          positionPct: Math.round(finalPct),
          dragDurationMs,
          honeypot,
        }),
      });
      const data = (await res.json()) as {
        verified?: boolean;
        verifiedToken?: string;
        error?: string;
      };
      if (res.ok && data.verified && data.verifiedToken) {
        try {
          window.sessionStorage.setItem(SESSION_KEY, data.verifiedToken);
        } catch {
          // ignore
        }
        setVerified(true);
        onVerifiedRef.current(true);
      } else {
        setErrorText(data.error ?? "Please try sliding into the green target.");
        await loadChallenge();
      }
    } catch {
      setErrorText("Network error verifying check. Please try again.");
      await loadChallenge();
    } finally {
      setSubmitting(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (verified || loadingChallenge || submitting) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartMsRef.current = performance.now();
    setDragging(true);
    setErrorText(null);
    setSliderPct(computePctFromClientX(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || verified) return;
    setSliderPct(computePctFromClientX(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || verified) return;
    setDragging(false);
    const finalPct = computePctFromClientX(e.clientX);
    setSliderPct(finalPct);
    submitPosition(finalPct);
  };

  if (verified) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-highway/60 bg-highway/15 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-green-300">
          <CheckCircle2 className="h-4 w-4 text-green-400" />
          <span>Human Verification Passed</span>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase text-green-400/80">
          Verified
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/90 p-3.5">
      {/* Hidden Honeypot Input for Bots */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-black text-white">
          <ShieldCheck className="h-4 w-4 text-lplate" />
          <span>Human Verification Check</span>
        </div>
        <button
          type="button"
          onClick={loadChallenge}
          disabled={loadingChallenge || submitting}
          title="New verification challenge"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-40"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loadingChallenge ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      <p className="text-[11px] text-slate-400">
        {submitting
          ? "Verifying..."
          : "Drag the yellow L-plate smoothly into the green zone to verify you are human."}
      </p>

      {/* Interactive Road Track */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDragging(false)}
        className="relative h-11 w-full cursor-grab select-none touch-none overflow-hidden rounded-xl border border-slate-700 bg-slate-950 active:cursor-grabbing"
      >
        {/* Subtle Road Dashed Centre Line */}
        <div className="pointer-events-none absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 border-t border-dashed border-slate-700" />

        {/* Green Target Drop Zone */}
        {!loadingChallenge && (
          <div
            className="pointer-events-none absolute bottom-1 top-1 w-11 -translate-x-1/2 rounded-lg border-2 border-dashed border-highway bg-highway/25"
            style={{ left: `${targetPct}%` }}
          />
        )}

        {/* Draggable Yellow L-Plate Handle */}
        <div
          className={`pointer-events-none absolute top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-slate-950 bg-lplate font-black text-sm text-slate-950 shadow-glowYellow transition-transform ${
            dragging ? "scale-110" : ""
          }`}
          style={{ left: `${sliderPct}%` }}
        >
          L
        </div>
      </div>

      {errorText && (
        <p className="text-[11px] font-bold text-rose-400">{errorText}</p>
      )}
    </div>
  );
}
