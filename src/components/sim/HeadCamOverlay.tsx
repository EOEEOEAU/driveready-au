"use client";

import React, { useEffect, useRef, useState } from "react";
import { CameraOff, Crosshair } from "lucide-react";
import {
  HeadLookZone,
  HeadPoseReading,
  HeadSensitivity,
  WebcamHeadTracker,
} from "@/lib/headTracker";

interface HeadCamOverlayProps {
  enabled: boolean;
  onPoseUpdate: (pose: HeadPoseReading) => void;
  onZoneTriggered: (zone: HeadLookZone) => void;
  onError?: (message: string) => void;
}

const ZONE_LABELS: Record<HeadLookZone, { label: string; color: string }> = {
  center: { label: "LOOKING AHEAD", color: "text-slate-300" },
  "rear-mirror": { label: "↑ REAR MIRROR", color: "text-sky-300" },
  "blind-spot-right": { label: "→ RIGHT BLIND SPOT", color: "text-lplate" },
  "blind-spot-left": { label: "← LEFT MIRROR", color: "text-blue-300" },
};

export function HeadCamOverlay({
  enabled,
  onPoseUpdate,
  onZoneTriggered,
  onError,
}: HeadCamOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackerRef = useRef<WebcamHeadTracker | null>(null);
  const lastZoneRef = useRef<HeadLookZone>("center");
  const lastTriggerAtRef = useRef<number>(0);

  const [status, setStatus] = useState<"idle" | "starting" | "active" | "error">(
    "idle"
  );
  const [errorText, setErrorText] = useState<string>("");
  const [sensitivity, setSensitivity] = useState<HeadSensitivity>("high");
  const [pose, setPose] = useState<HeadPoseReading>({
    yaw: 0,
    pitch: 0,
    zone: "center",
    calibrated: false,
    confidence: 0,
  });

  // Keep latest callbacks in refs so the camera stream doesn't restart on re-render
  const onPoseRef = useRef(onPoseUpdate);
  const onZoneRef = useRef(onZoneTriggered);
  const onErrorRef = useRef(onError);
  onPoseRef.current = onPoseUpdate;
  onZoneRef.current = onZoneTriggered;
  onErrorRef.current = onError;

  useEffect(() => {
    trackerRef.current?.setSensitivity(sensitivity);
  }, [sensitivity]);

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setErrorText("");
      lastZoneRef.current = "center";
      onPoseRef.current({
        yaw: 0,
        pitch: 0,
        zone: "center",
        calibrated: false,
        confidence: 0,
      });
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let timerId: number | null = null;

    const startCamera = async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        const msg = "Webcam API not available in this browser.";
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

        const tracker = new WebcamHeadTracker();
        tracker.setSensitivity(sensitivity);
        trackerRef.current = tracker;
        setStatus("active");

        // Process at ~20 Hz (50ms) for ultra-low CPU usage alongside 60 FPS canvas
        timerId = window.setInterval(() => {
          if (!videoRef.current || !trackerRef.current) return;
          const reading = trackerRef.current.processFrame(videoRef.current);
          setPose(reading);
          onPoseRef.current(reading);

          const now = performance.now();
          if (
            reading.calibrated &&
            reading.zone !== "center" &&
            (reading.zone !== lastZoneRef.current ||
              now - lastTriggerAtRef.current > 1100)
          ) {
            lastTriggerAtRef.current = now;
            onZoneRef.current(reading.zone);
          }
          lastZoneRef.current = reading.zone;
        }, 50);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === "NotAllowedError"
            ? "Camera permission denied — tap mirrors on screen instead."
            : "No webcam detected — tap mirrors on screen instead.";
        setStatus("error");
        setErrorText(msg);
        onErrorRef.current?.(msg);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearInterval(timerId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  if (!enabled) return null;

  const zoneInfo = ZONE_LABELS[pose.zone];
  const dotLeftPct = 50 + pose.yaw * 38;
  const dotTopPct = 50 + pose.pitch * 38;

  const borderClass =
    pose.zone === "rear-mirror"
      ? "border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.5)]"
      : pose.zone === "blind-spot-right"
      ? "border-lplate shadow-[0_0_16px_rgba(250,204,21,0.5)]"
      : pose.zone === "blind-spot-left"
      ? "border-blue-400 shadow-[0_0_16px_rgba(96,165,250,0.5)]"
      : "border-slate-700";

  return (
    <div
      className={`absolute left-3 top-3 z-20 w-36 overflow-hidden rounded-xl border-2 bg-slate-950/90 backdrop-blur-sm transition-all ${borderClass}`}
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
          <div className="relative h-24 w-full overflow-hidden bg-slate-900">
            <video
              ref={videoRef}
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover opacity-85"
            />

            {/* Zone Edge Indicators */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-1.5 transition-opacity ${
                pose.zone === "rear-mirror"
                  ? "bg-sky-400 opacity-100"
                  : "bg-sky-400/30 opacity-40"
              }`}
            />
            <div
              className={`pointer-events-none absolute inset-y-0 right-0 w-1.5 transition-opacity ${
                pose.zone === "blind-spot-right"
                  ? "bg-lplate opacity-100"
                  : "bg-lplate/30 opacity-40"
              }`}
            />
            <div
              className={`pointer-events-none absolute inset-y-0 left-0 w-1.5 transition-opacity ${
                pose.zone === "blind-spot-left"
                  ? "bg-blue-400 opacity-100"
                  : "bg-blue-400/30 opacity-40"
              }`}
            />

            {/* Subtle Center Crosshair + Live Head Dot */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40" />
            {status === "active" && (
              <div
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-lplate shadow transition-all duration-75"
                style={{ left: `${dotLeftPct}%`, top: `${dotTopPct}%` }}
              />
            )}

            {status === "starting" && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-[10px] font-bold text-slate-300">
                Starting cam...
              </div>
            )}
            {status === "active" && !pose.calibrated && (
              <div className="absolute inset-x-0 bottom-0 bg-slate-950/80 py-0.5 text-center text-[9px] font-bold text-lplate">
                Look ahead...
              </div>
            )}
          </div>

          {/* Mini Footer: Live Zone + Recenter + Sensitivity */}
          <div className="flex items-center justify-between gap-1 bg-slate-950 px-2 py-1">
            <span
              className={`truncate font-mono text-[9px] font-black ${zoneInfo.color}`}
            >
              {zoneInfo.label}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setSensitivity((s) => (s === "high" ? "normal" : "high"))
                }
                title="Toggle head-turn sensitivity"
                className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[8px] font-bold text-slate-300 hover:bg-slate-700"
              >
                {sensitivity === "high" ? "HI" : "STD"}
              </button>
              <button
                type="button"
                onClick={() => trackerRef.current?.recenter()}
                title="Recenter neutral head position"
                className="rounded bg-slate-800 p-0.5 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <Crosshair className="h-3 w-3" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
