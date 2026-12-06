"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, Lock, LogOut } from "lucide-react";
import {
  AuthUser,
  driveReadyRepo,
  GlobalTrialStatus,
  SIM_FREE_TRIAL_SECONDS,
} from "@/lib/storage";
import {
  completeNetlifyAuthCallback,
  logoutNetlifyIdentity,
} from "@/lib/googleAuth";
import { Button } from "@/components/ui/Button";

const PUBLIC_PATHS = ["/login", "/pricing"];

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [trial, setTrial] = useState<GlobalTrialStatus>({
    isCooldown: false,
    remainingSec: SIM_FREE_TRIAL_SECONDS,
    cooldownRemainingSec: 0,
    cooldownUntil: null,
  });

  const isPublicPath = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  useEffect(() => {
    let active = true;

    const sync = async () => {
      // Complete Netlify Identity Google OAuth redirect if returning from Google
      const oauthUser = await completeNetlifyAuthCallback();
      if (!active) return;

      if (oauthUser) {
        const next = driveReadyRepo.loginOrSignUpWithGoogle({
          role: oauthUser.role,
          name: oauthUser.name,
          email: oauthUser.email,
        });
        setAuthUser(next.authUser);
        setTrial(driveReadyRepo.getGlobalTrialStatus());
        setChecked(true);
        if (pathname === "/login") {
          router.replace(oauthUser.role === "trainer" ? "/trainer" : "/");
        }
        return;
      }

      const user = driveReadyRepo.getState().authUser;
      setAuthUser(user);
      setTrial(driveReadyRepo.getGlobalTrialStatus());
      setChecked(true);

      if (!user && !isPublicPath) {
        const search =
          typeof window !== "undefined" ? window.location.search : "";
        const target = `${pathname}${search}`;
        const roleHint = pathname.startsWith("/trainer") ? "&role=trainer" : "";
        router.replace(
          `/login?next=${encodeURIComponent(target)}${roleHint}`
        );
      }
    };

    sync();

    const onStateChange = () => {
      const user = driveReadyRepo.getState().authUser;
      setAuthUser(user);
      if (!user && !isPublicPath) {
        router.replace("/login");
      }
    };

    window.addEventListener("driveready-state-change", onStateChange);
    window.addEventListener("storage", onStateChange);
    return () => {
      active = false;
      window.removeEventListener("driveready-state-change", onStateChange);
      window.removeEventListener("storage", onStateChange);
    };
  }, [pathname, router, isPublicPath]);

  // Global 1-second Trial Clock (5 mins active -> 60 mins cooldown across ALL functions)
  useEffect(() => {
    if (!checked || !authUser || isPublicPath) return;

    setTrial(driveReadyRepo.getGlobalTrialStatus());
    const interval = window.setInterval(() => {
      const nextStatus = driveReadyRepo.tickGlobalTrial();
      setTrial(nextStatus);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [checked, authUser, isPublicPath]);

  if (isPublicPath) {
    return <>{children}</>;
  }

  if (!checked || !authUser) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-slate-800 bg-road-card p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-slate-950 bg-lplate text-2xl font-black text-slate-950">
          L
        </div>
        <p className="mt-4 text-sm font-bold text-white">
          Redirecting to Sign In...
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Please sign up or log in as a Student or Trainer to continue.
        </p>
      </div>
    );
  }

  // 5-Minute Trial Finished -> Block ALL Functions for 60-Minute Cooldown
  if (trial.isCooldown) {
    const unlockTimeLabel = trial.cooldownUntil
      ? new Date(trial.cooldownUntil).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

    return (
      <div className="mx-auto mt-8 max-w-lg rounded-2xl border-2 border-lplate/60 bg-road-card p-7 text-center sm:p-9">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lplate/15 text-lplate">
          <Lock className="h-7 w-7" />
        </div>
        <span className="mt-3 inline-block rounded-full bg-lplate/20 px-3 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-lplate">
          5-Minute Trial Ended · 60-Minute Cooldown
        </span>
        <h1 className="mt-2.5 text-2xl font-black text-white">
          Trial Cooldown Active
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Your 5-minute trial session for all Student &amp; Trainer functions
          has finished. Paid subscriptions are currently{" "}
          <strong className="text-lplate">blocked (Coming Soon)</strong> — your
          next 5-minute trial unlocks automatically after 60 minutes.
        </p>

        <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Next 5-Min Trial Unlocks In
          </p>
          <p className="mt-1 font-mono text-4xl font-black text-lplate">
            {formatCountdown(trial.cooldownRemainingSec)}
          </p>
          {unlockTimeLabel && (
            <p className="mt-1 text-[11px] text-slate-400">
              Available again at{" "}
              <strong className="text-white">{unlockTimeLabel}</strong>
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/pricing">
            <Button variant="secondary" size="sm">
              View Upcoming Plans
            </Button>
          </Link>
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              await logoutNetlifyIdentity();
              driveReadyRepo.logout();
              router.replace("/login");
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Log Out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Slim Global Trial Countdown Strip across ALL Functions */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-lplate/40 bg-lplate/10 px-4 py-2 text-xs">
        <span className="inline-flex items-center gap-2 font-bold text-lplate">
          <Clock className="h-3.5 w-3.5" />
          <span>
            Trial Version:{" "}
            <strong className="font-mono text-sm">
              {formatCountdown(trial.remainingSec)}
            </strong>{" "}
            left across all functions · 60-min wait after 5 mins
          </span>
        </span>
        <Link
          href="/pricing"
          className="rounded-lg border border-lplate/40 bg-slate-900/90 px-2.5 py-1 text-[11px] font-black text-lplate hover:bg-slate-800"
        >
          Subscriptions Coming Soon
        </Link>
      </div>

      {children}
    </div>
  );
}
