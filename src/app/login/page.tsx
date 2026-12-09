"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Crown,
} from "lucide-react";
import {
  fetchNetlifyIdentityStatus,
  IdentityProviderStatus,
  startNetlifyGoogleOAuth,
} from "@/lib/googleAuth";
import { HumanVerification } from "@/components/ui/HumanVerification";
import { driveReadyRepo } from "@/lib/storage";

function GoogleLogo() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.28 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77z"
      />
    </svg>
  );
}

function LoginContent() {
  const [identityStatus, setIdentityStatus] = useState<IdentityProviderStatus>({
    checked: false,
    identityEnabled: false,
    googleEnabled: false,
    disableSignup: false,
    isLocalhost: false,
  });
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [humanVerified, setHumanVerified] = useState(false);
  const [isIosApp, setIsIosApp] = useState(false);

  useEffect(() => {
    fetchNetlifyIdentityStatus().then((st) => setIdentityStatus(st));
    if (typeof window !== "undefined") {
      const wk = (window as unknown as { webkit?: { messageHandlers?: { appleAuth?: unknown } } }).webkit;
      setIsIosApp(Boolean(wk?.messageHandlers?.appleAuth));
    }
  }, []);

  const handleAppleSignIn = () => {
    if (!humanVerified) {
      setGoogleNotice("Please complete the Human Verification Check first.");
      return;
    }
    const wk = (
      window as unknown as {
        webkit?: {
          messageHandlers?: { appleAuth?: { postMessage: (v: unknown) => void } };
        };
      }
    ).webkit;
    wk?.messageHandlers?.appleAuth?.postMessage({ action: "signIn" });
  };

  const handleGoogleContinue = async () => {
    if (!humanVerified) {
      setGoogleNotice("Please complete the Human Verification Check first.");
      return;
    }
    setGoogleNotice(null);
    setGoogleBusy(true);
    try {
      const res = await startNetlifyGoogleOAuth();
      if (!res.started) {
        if (res.reason === "localhost") {
          setGoogleNotice(
            "Google Sign-In is available on the live DriveReady AU web app."
          );
        } else {
          setGoogleNotice(
            "Google Sign-In is temporarily unavailable. Please try again in a moment."
          );
        }
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-10">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-slate-950 bg-lplate text-3xl font-black text-slate-950 shadow-glowYellow">
          L
        </div>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-white">
          Sign In to DriveReady AU
        </h1>
        <p className="mt-1.5 text-xs text-slate-400">
          One Google login for Students &amp; Driving Trainers — your portal
          opens automatically based on your email address.
        </p>
      </div>

      {/* Single Clean Google-Only Sign Up / Sign In Card */}
      <div className="space-y-5 rounded-2xl border border-slate-800 bg-road-card p-6 sm:p-7">
        <HumanVerification onVerified={setHumanVerified} />

        <div className="space-y-2">
          {isIosApp && (
            <button
              type="button"
              disabled={!humanVerified}
              onClick={handleAppleSignIn}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/20 bg-black px-5 py-3.5 text-sm font-black text-white shadow-md transition-all hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span></span>
              <span>Sign in with Apple</span>
            </button>
          )}

          <button
            type="button"
            disabled={googleBusy || !humanVerified}
            onClick={handleGoogleContinue}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-black text-slate-900 shadow-md transition-all hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <GoogleLogo />
            <span>
              {googleBusy
                ? "Redirecting to Google..."
                : "Continue with Google"}
            </span>
          </button>

          {!humanVerified && (
            <p className="text-center text-[11px] font-semibold text-amber-300">
              Complete the Human Verification Check above to enable Google Sign-In.
            </p>
          )}
        </div>

        {identityStatus.checked && identityStatus.googleEnabled && (
          <p className="text-center text-xs font-bold text-green-400">
            ✓ Google Sign-Up &amp; Sign-In active
          </p>
        )}

        {googleNotice && (
          <div className="rounded-xl border border-lplate/40 bg-lplate/10 p-3.5 text-xs leading-relaxed text-lplate">
            <p>{googleNotice}</p>
          </div>
        )}
      </div>

      {/* Public Onboarding Guide & Subscription Links */}
      <section className="rounded-2xl border border-slate-800 p-4 text-sm text-slate-300">
        <h2 className="font-bold text-white">Explore with sample data</h2>
        <p className="mt-1 text-xs">No registration required. Sample records stay on this device. Paid features use the normal trial and subscription rules.</p>
        <div className="mt-3 flex gap-3">
          {(["student", "trainer"] as const).map((role) => <button key={role} type="button" className="rounded-lg border border-slate-600 px-3 py-2" onClick={() => {
            driveReadyRepo.openSampleAccount(role);
            window.location.assign(role === "trainer" ? "/trainer" : "/");
          }}>Explore {role === "student" ? "learner" : "trainer"}</button>)}
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center">
        <Link
          href="/guide"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-lplate hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5 text-lplate" />
          Onboarding Guide (EN / 繁體中文)
        </Link>
        <Link
          href="/pricing"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-lplate hover:underline"
        >
          <Crown className="h-3.5 w-3.5" />
          Subscription Cart &amp; Redeem Code →
        </Link>
        <Link
          href="/privacy"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white hover:underline"
        >
          Privacy &amp; Terms
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading Sign In...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
