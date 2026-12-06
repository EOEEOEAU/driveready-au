"use client";

import React, { useEffect, useRef, useState } from "react";
import { CameraOff, Hand, RefreshCw } from "lucide-react";
import {
  HandGestureCommand,
  HandGestureReading,
  HandGestureTracker,
} from "@/lib/handGestureTracker";

interface HandGestureOverlayProps {
  enabled: boolean;
  onGestureUpdate: (reading: HandGestureReading) => void;
  onError?: (message: string) => void;
}

const GESTURE_META: Record<
  HandGestureCommand,
  { badge: string; border: string; text: string }
> = {
  neutral: {
    badge: "READY · SHOW HAND",
    border: "border-slate-700",
    text: "text-slate-300",
  },
  accelerate: {
    badge: "✊ STONE · GAS",
    border: "border-highway shadow-[0_0_18px_rgba(22,163,74,0.55)]",
    text: "text-green-300",
  },
  left: {
    badge: "⬅ LEFT HAND",
    border: "border-lplate shadow-[0_0_18px_rgba(250,204,21,0.55)]",
    text: "text-lplate",
  },
  right: {
    badge: "➡ RIGHT HAND",
    border: "border-sky-400 shadow-[0_0_18px_rgba(56,189,248,0.55)]",
    text: "text-sky-300",
  },
  stop: {
    badge: "✋✋ TWO HANDS · STOP",
    border: "border-pplate shadow-[0_0_20px_rgba(225,29,72,0.65)]",
    text: "text-rose-300",
  },
};

export function HandGestureOverlay({
  enabled,
  onGestureUpdate,
  onError,
}: HandGestureOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackerRef = useRef<HandGestureTracker | null>(null);

  const [status, setStatus] = useState<"idle" | "starting" | "active" | "error">(
    "idle"
  );
  const [errorText, setErrorText] = useState("");
  const [reading, setReading] = useState<HandGestureReading>({
    command: "neutral",
    handsDetected: 0,
    confidence: 0,
    engine: "local-vision",
    debugLabel: "Starting Hand Sensor...",
  });

  const onGestureRef = useRef(onGestureUpdate);
  const onErrorRef = useRef(onError);
  onGestureRef.current = onGestureUpdate;
  onErrorRef.current = onError;

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setErrorText("");
      onGestureRef.current({
        command: "neutral",
        handsDetected: 0,
        confidence: 0,
        engine: "local-vision",
        debugLabel: "Hand Gestures OFF",
      });
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let timerId: number | null = null;

    const start = async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        const msg = "Camera API not available — use the touch buttons below.";
        setStatus("error");
        setErrorText(msg);
        onErrorRef.current?.(msg);
        return;
      }

      setStatus("starting");
      setErrorText("");

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 320 },
            height: { ideal: 240 },
            facingMode: "user",
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const tracker = new HandGestureTracker();
        trackerRef.current = tracker;
        setStatus("active");

        // Load MediaPipe HandLandmarker asynchronously while fast local fallback runs immediately
        tracker.initMediaPipe().catch(() => {});

        // 15 Hz processing — smooth response while preserving mobile battery & 60 FPS canvas
        timerId = window.setInterval(() => {
          if (!videoRef.current || !trackerRef.current) return;
          const next = trackerRef.current.processFrame(videoRef.current);
          setReading(next);
          onGestureRef.current(next);
        }, 65);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === "NotAllowedError"
            ? "Camera denied — allow front camera or use touch buttons below."
            : "No front camera found — use touch buttons below.";
        setStatus("error");
        setErrorText(msg);
        onErrorRef.current?.(msg);
      }
    };

    start();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearInterval(timerId);
      trackerRef.current?.dispose();
      trackerRef.current = null;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  const meta = GESTURE_META[reading.command];

  return (
    <div
      className={`absolute right-2 top-2 z-20 w-36 overflow-hidden rounded-xl border-2 bg-slate-950/92 backdrop-blur-sm transition-all sm:right-3 sm:top-3 sm:w-44 ${meta.border}`}
    >
      {status === "error" ? (
        <div className="flex flex-col items-center justify-center p-2.5 text-center">
          <CameraOff className="h-4 w-4 text-rose-400" />
          <p className="mt-1 text-[10px] leading-tight text-slate-300">
            {errorText}
          </p>
        </div>
      ) : (
        <>
          <div className="relative h-24 w-full overflow-hidden bg-slate-900 sm:h-28">
            <video
              ref={videoRef}
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover opacity-85"
            />

            {/* Subtle Left / Center / Right Zone Guides */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3">
              <div
                className={`border-r border-white/15 transition-colors ${
                  reading.command === "left" || reading.command === "stop"
                    ? "bg-lplate/20"
                    : ""
                }`}
              />
              <div
                className={`border-r border-white/15 transition-colors ${
                  reading.command === "accelerate" ? "bg-highway/25" : ""
                }`}
              />
              <div
                className={`transition-colors ${
                  reading.command === "right" || reading.command === "stop"
                    ? "bg-sky-400/20"
                    : ""
                }`}
              />
            </div>

            {/* Top Engine Pill */}
            <div className="pointer-events-none absolute left-1.5 top-1 flex items-center gap-1 rounded bg-slate-950/80 px-1.5 py-0.5 text-[8px] font-black uppercase text-slate-300">
              <Hand className="h-2.5 w-2.5 text-lplate" />
              {reading.engine === "mediapipe" ? "AI HAND" : "FAST CAM"}
            </div>

            {status === "starting" && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 text-[10px] font-bold text-slate-300">
                Starting cam...
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-1 bg-slate-950 px-2 py-1">
            <span
              className={`truncate font-mono text-[9px] font-black ${meta.text}`}
            >
              {meta.badge}
            </span>
            <button
              type="button"
              onClick={() => trackerRef.current?.recalibrateFallback()}
              title="Recalibrate hand camera"
              className="rounded bg-slate-800 p-0.5 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
