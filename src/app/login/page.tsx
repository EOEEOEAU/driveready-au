"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Crown,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import {
  fetchNetlifyIdentityStatus,
  IdentityProviderStatus,
  startNetlifyGoogleOAuth,
} from "@/lib/googleAuth";
import { HumanVerification } from "@/components/ui/HumanVerification";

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

  useEffect(() => {
    fetchNetlifyIdentityStatus().then((st) => setIdentityStatus(st));
  }, []);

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
            "Google Sign-In via Netlify Identity runs on https://drivereadyau.netlify.app (Identity does not run on localhost)."
          );
        } else if (res.reason === "identity-disabled") {
          setGoogleNotice(
            "Netlify Identity is not enabled yet. Click the link below to enable Identity & Google provider."
          );
        } else if (res.reason === "google-disabled") {
          setGoogleNotice(
            "Google provider is not enabled yet in Netlify Identity settings. Turn on Google under External Providers."
          );
        } else {
          setGoogleNotice(
            "Unable to start Google Sign-In right now. Check Netlify Identity settings."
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
            {!identityStatus.isLocalhost && (
              <a
                href="https://app.netlify.com/projects/drivereadyau/identity"
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-bold underline"
              >
                Enable Google in Netlify Identity
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        <div className="space-y-2.5 border-t border-slate-800 pt-4 text-xs text-slate-300">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-lplate" />
            <span>
              <strong className="text-white">Students:</strong> Sign in with
              Google to start your 4-step Australian driving path &amp; 5-minute
              free trial.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-400" />
            <span>
              <strong className="text-white">Driving Trainers:</strong>{" "}
              Registered trainer Google emails open the Trainer Portal
              automatically.
            </span>
          </div>
        </div>
      </div>

      {/* Public Onboarding Guide & Subscription Links */}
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
