"use client";

export interface CameraOpenResult {
  ok: boolean;
  stream?: MediaStream;
  error?: string;
  errorCode?: string;
}

/**
 * Opens the front/user camera reliably across iOS Safari, Android Chrome, and Desktop browsers.
 * Must be called from a user tap/click whenever possible, with a 3-tier constraint fallback
 * so OverconstrainedError or missing facingMode tags never block the camera.
 */
export async function openBestCameraStream(): Promise<CameraOpenResult> {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      ok: false,
      error: "Camera is only available in the browser.",
      errorCode: "NO_WINDOW",
    };
  }

  if (!window.isSecureContext) {
    return {
      ok: false,
      error: "Camera requires HTTPS. Open https://drivereadyau.netlify.app.",
      errorCode: "INSECURE_CONTEXT",
    };
  }

  const getUserMedia = navigator.mediaDevices?.getUserMedia?.bind(
    navigator.mediaDevices
  );
  if (!getUserMedia) {
    return {
      ok: false,
      error:
        "This browser blocked camera API. Open in Safari or Chrome directly.",
      errorCode: "NO_MEDIA_DEVICES",
    };
  }

  const attempts: MediaStreamConstraints[] = [
    {
      video: {
        facingMode: { ideal: "user" },
        width: { ideal: 320 },
        height: { ideal: 240 },
      },
      audio: false,
    },
    {
      video: { facingMode: "user" },
      audio: false,
    },
    {
      video: true,
      audio: false,
    },
  ];

  let lastErr: unknown = null;

  for (const constraints of attempts) {
    try {
      const stream = await getUserMedia(constraints);
      return { ok: true, stream };
    } catch (err) {
      lastErr = err;
      const name = err instanceof Error ? err.name : "";
      // Stop immediately if user explicitly denied permission or camera is locked by another app
      if (
        name === "NotAllowedError" ||
        name === "PermissionDeniedError" ||
        name === "NotReadableError" ||
        name === "TrackStartError" ||
        name === "SecurityError"
      ) {
        break;
      }
      // Otherwise retry with simpler constraints (e.g. OverconstrainedError / NotFoundError)
    }
  }

  const errName = lastErr instanceof Error ? lastErr.name : "UnknownError";
  if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
    return {
      ok: false,
      errorCode: errName,
      error:
        "Camera permission blocked. Allow Camera in browser site settings, then tap Retry.",
    };
  }
  if (errName === "NotReadableError" || errName === "TrackStartError") {
    return {
      ok: false,
      errorCode: errName,
      error:
        "Camera is busy in another app or tab. Close it and tap Retry.",
    };
  }
  if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
    return {
      ok: false,
      errorCode: errName,
      error: "No camera detected on this device. Use the touch pedals below.",
    };
  }
  return {
    ok: false,
    errorCode: errName,
    error: `Could not open camera (${errName}). Tap Retry or use touch pedals.`,
  };
}

export async function attachStreamToVideo(
  video: HTMLVideoElement,
  stream: MediaStream
): Promise<void> {
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.setAttribute("playsinline", "true");
  video.setAttribute("webkit-playsinline", "true");
  video.srcObject = stream;

  if (video.readyState < 1) {
    await new Promise<void>((resolve) => {
      const onLoaded = () => {
        video.removeEventListener("loadedmetadata", onLoaded);
        resolve();
      };
      video.addEventListener("loadedmetadata", onLoaded);
      window.setTimeout(resolve, 1200);
    });
  }

  try {
    await video.play();
  } catch {
    // Autoplay promise can reject transiently even when frames are flowing
  }
}
