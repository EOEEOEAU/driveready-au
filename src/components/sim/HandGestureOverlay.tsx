"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CameraOff, Hand, RefreshCw } from "lucide-react";
import {
  HandGestureCommand,
  HandGestureReading,
  HandGestureTracker,
} from "@/lib/handGestureTracker";
import {
  attachStreamToVideo,
  openBestCameraStream,
} from "@/lib/cameraHelper";

interface HandGestureOverlayProps {
  enabled: boolean;
  initialStream?: MediaStream | null;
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
  initialStream,
  onGestureUpdate,
  onError,
}: HandGestureOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackerRef = useRef<HandGestureTracker | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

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

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    trackerRef.current?.dispose();
    trackerRef.current = null;
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((t) => t.stop());
      activeStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const bootCamera = useCallback(
    async (preAcquired?: MediaStream | null) => {
      stopCamera();
      setStatus("starting");
      setErrorText("");

      let stream: MediaStream | null =
        preAcquired && preAcquired.active ? preAcquired : null;

      if (!stream) {
        const res = await openBestCameraStream();
        if (!res.ok || !res.stream) {
          const msg =
            res.error ?? "Unable to open camera. Tap Retry or use touch pedals.";
          setStatus("error");
          setErrorText(msg);
          onErrorRef.current?.(msg);
          return;
        }
        stream = res.stream;
      }

      activeStreamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        stopCamera();
        setStatus("error");
        setErrorText("Video view not ready — tap Retry Camera.");
        return;
      }

      await attachStreamToVideo(video, stream);

      const tracker = new HandGestureTracker();
      trackerRef.current = tracker;
      setStatus("active");

      // Load MediaPipe HandLandmarker in background while local vision runs immediately
      tracker.initMediaPipe().catch(() => {});

      timerRef.current = window.setInterval(() => {
        if (!videoRef.current || !trackerRef.current) return;
        const next = trackerRef.current.processFrame(videoRef.current);
        setReading(next);
        onGestureRef.current(next);
      }, 65);
    },
    [stopCamera]
  );

  useEffect(() => {
    if (!enabled) {
      stopCamera();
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

    bootCamera(initialStream);

    return () => {
      stopCamera();
    };
  }, [enabled, initialStream, bootCamera, stopCamera]);

  if (!enabled) return null;

  const meta = GESTURE_META[reading.command];

  return (
    <div
      className={`absolute right-2 top-2 z-20 w-40 overflow-hidden rounded-xl border-2 bg-slate-950/92 backdrop-blur-sm transition-all sm:right-3 sm:top-3 sm:w-48 ${
        status === "error" ? "border-pplate" : meta.border
      }`}
    >
      {/* Keep <video> permanently mounted so Retry never races a null videoRef! */}
      <div
        className={`relative h-24 w-full overflow-hidden bg-slate-900 sm:h-28 ${
          status === "error" ? "hidden" : "block"
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full -scale-x-100 object-cover opacity-90"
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
            Opening camera...
          </div>
        )}
      </div>

      {status === "error" ? (
        <div className="flex flex-col items-center justify-center gap-2 p-3 text-center">
          <CameraOff className="h-5 w-5 text-rose-400" />
          <p className="text-[10px] leading-snug text-slate-200">{errorText}</p>
          <button
            type="button"
            onClick={() => bootCamera(null)}
            className="inline-flex items-center gap-1 rounded-lg bg-lplate px-2.5 py-1 text-[10px] font-black text-slate-950 hover:opacity-90"
          >
            <RefreshCw className="h-3 w-3" />
            Retry Camera
          </button>
        </div>
      ) : (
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
      )}
    </div>
  );
}
