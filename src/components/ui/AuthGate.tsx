"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, KeyRound, Lock, LogOut, ShoppingCart, Sparkles } from "lucide-react";
import {
  ActiveSubscription,
  AuthUser,
  driveReadyRepo,
  GlobalTrialStatus,
  isSubscriptionEntitled,
  RedeemedAccessInfo,
  SIM_FREE_TRIAL_SECONDS,
} from "@/lib/storage";
import {
  completeNetlifyAuthCallback,
  logoutNetlifyIdentity,
} from "@/lib/googleAuth";
import { triggerIosSyncEntitlements } from "@/lib/applePayClient";
import { Button } from "@/components/ui/Button";

const PUBLIC_PATHS = ["/login", "/pricing", "/guide", "/privacy", "/account"];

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
  const [redeemed, setRedeemed] = useState<RedeemedAccessInfo | null>(null);
  const [activeSub, setActiveSub] = useState<ActiveSubscription | null>(null);
  const [trial, setTrial] = useState<GlobalTrialStatus>({
    isCooldown: false,
    remainingSec: SIM_FREE_TRIAL_SECONDS,
    cooldownRemainingSec: 0,
    cooldownUntil: null,
  });

  // Inline redeem code input on cooldown screen
  const [codeInput, setCodeInput] = useState("");
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const isPublicPath = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  useEffect(() => {
    let active = true;

    const sync = async () => {
      const st = driveReadyRepo.getState();
      setAuthUser(st.authUser);
      setRedeemed(st.redeemedAccess);
      setActiveSub(st.activeSubscription);
      setTrial(driveReadyRepo.getGlobalTrialStatus());
      setChecked(true);

      const oauthUser = await completeNetlifyAuthCallback();
      if (!active) return;

      if (oauthUser) {
        const next = driveReadyRepo.loginOrSignUpWithGoogle({
          name: oauthUser.name,
          email: oauthUser.email,
          identityRoles: oauthUser.identityRoles,
        });
        setAuthUser(next.authUser);
        setRedeemed(next.redeemedAccess);
        setActiveSub(next.activeSubscription);
        setTrial(driveReadyRepo.getGlobalTrialStatus());
        if (pathname === "/login") {
          router.replace("/");
        }
        return;
      }

      if (!st.authUser && !isPublicPath) {
        const search =
          typeof window !== "undefined" ? window.location.search : "";
        const target = `${pathname}${search}`;
        const loginUrl = `/login?next=${encodeURIComponent(target)}`;
        router.replace(loginUrl);
        window.setTimeout(() => {
          if (typeof window !== "undefined" && window.location.pathname !== "/login") {
            window.location.replace(loginUrl);
          }
        }, 600);
      }
    };

    sync();

    const onStateChange = () => {
      const st = driveReadyRepo.getState();
      setAuthUser(st.authUser);
      setRedeemed(st.redeemedAccess);
      setActiveSub(st.activeSubscription);
      if (!st.authUser && !isPublicPath) {
        router.replace("/login");
      }
    };

    // Bridge receiver for native iOS Sign in with Apple (App Store Guideline 4.8)
    if (typeof window !== "undefined") {
      (window as unknown as Record<string, unknown>).__drivereadyIosAppleSignInCallback = (
        payload: { name?: string; email?: string; userId?: string }
      ) => {
        const cleanEmail =
          payload.email?.trim().toLowerCase() ||
          `${payload.userId || "apple-user"}@privaterelay.appleid.com`;
        const cleanName = payload.name?.trim() || "Apple User";
        const next = driveReadyRepo.loginOrSignUpWithGoogle({
          name: cleanName,
          email: cleanEmail,
          provider: "apple",
          appleUserId: payload.userId,
        });
        setAuthUser(next.authUser);
        setRedeemed(next.redeemedAccess);
        setActiveSub(next.activeSubscription);
        if (pathname === "/login") {
          router.replace("/");
        }
      };
    }

    // Bridge receiver for native iOS App Store StoreKit 2 verified transactions
    if (typeof window !== "undefined") {
      window.__drivereadyIosEntitlementCallback = async (payload) => {
        try {
          const cur = driveReadyRepo.getState();
          const res = await fetch("/api/payments/apple-pay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "verify-ios-iap",
              iosTransactionId: payload.transactionId,
              iosProductId: payload.productId,
              iosJwsRepresentation: payload.jwsRepresentation,
              customerEmail: cur.authUser?.email ?? "",
            }),
          });
          const data = (await res.json()) as {
            ok?: boolean;
            subscription?: ActiveSubscription;
          };
          if (res.ok && data.ok && data.subscription) {
            const nextState =
              driveReadyRepo.activateConfirmedApplePaySubscription({
                subscription: data.subscription,
              });
            setActiveSub(nextState.activeSubscription);
            setAuthUser(nextState.authUser);
          }
        } catch {
          // ignore network hiccup
        }
      };

      triggerIosSyncEntitlements();
    }

    window.addEventListener("driveready-state-change", onStateChange);
    window.addEventListener("storage", onStateChange);
    return () => {
      active = false;
      window.removeEventListener("driveready-state-change", onStateChange);
      window.removeEventListener("storage", onStateChange);
    };
  }, [pathname, router, isPublicPath]);

  const hasPaidSub = isSubscriptionEntitled(activeSub);
  const isUnlocked = Boolean(redeemed) || hasPaidSub;

  // Global 1-second Trial Clock (5 mins active -> 60 mins cooldown across ALL functions when not redeemed)
  useEffect(() => {
    if (!checked || !authUser || isPublicPath || isUnlocked) return;

    setTrial(driveReadyRepo.getGlobalTrialStatus());
    const interval = window.setInterval(() => {
      const nextStatus = driveReadyRepo.tickGlobalTrial();
      setTrial(nextStatus);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [checked, authUser, isPublicPath, isUnlocked]);

  const handleRedeemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = driveReadyRepo.redeemAccessCode(codeInput);
    if (!res.ok) {
      setCodeMsg({ ok: false, text: res.error ?? "Invalid redeem code." });
      return;
    }
    setRedeemed(res.redeemed ?? null);
    setCodeInput("");
    setCodeMsg({
      ok: true,
      text: `Unlocked ${res.redeemed?.label ?? "Full Access"}!`,
    });
  };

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
          Please sign up or log in to continue.
        </p>
        <div className="mt-4">
          <Link href="/login">
            <Button size="sm" variant="primary">
              Sign In / Sign Up
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // 5-Minute Trial Finished -> Block ALL Functions for 60-Minute Cooldown (unless Redeem Code entered!)
  if (!isUnlocked && trial.isCooldown) {
    const unlockTimeLabel = trial.cooldownUntil
      ? new Date(trial.cooldownUntil).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

    return (
      <div className="mx-auto mt-6 max-w-lg space-y-4">
        <div className="rounded-2xl border-2 border-lplate/60 bg-road-card p-7 text-center sm:p-8">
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
            Your 5-minute trial has ended. Wait 60 minutes for your next free
            session, place a subscription order in our cart, or enter a{" "}
            <strong className="text-lplate">Redeem Code</strong> below to unlock
            full access right away.
          </p>

          <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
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

          {/* Redeem Code Unlock Form */}
          <form onSubmit={handleRedeemSubmit} className="mt-5 space-y-2 text-left">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
              <KeyRound className="h-3.5 w-3.5 text-lplate" />
              Have a Redeem Code? Unlock Full Access Now
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Enter code (e.g. DRAU-STU-...)"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs uppercase text-white placeholder:text-slate-500 focus:border-lplate focus:outline-none"
              />
              <Button type="submit" variant="primary" size="sm">
                Redeem
              </Button>
            </div>
            {codeMsg && (
              <p
                className={`text-xs font-bold ${
                  codeMsg.ok ? "text-green-400" : "text-rose-400"
                }`}
              >
                {codeMsg.text}
              </p>
            )}
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-slate-800 pt-4">
            <Link href="/pricing">
              <Button variant="success" size="sm">
                <ShoppingCart className="h-3.5 w-3.5" />
                Order Subscription Plan
              </Button>
            </Link>
            <Button
              variant="secondary"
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
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isUnlocked ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-highway/50 bg-highway/15 px-4 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-green-300">
            <Sparkles className="h-3.5 w-3.5 text-lplate" />
            {hasPaidSub && activeSub
              ? `${activeSub.planName} · ${
                  activeSub.autoRenew
                    ? `Auto-Renews ${new Date(
                        activeSub.currentPeriodEnd
                      ).toLocaleDateString("en-AU")}`
                    : `Cancels ${new Date(
                        activeSub.currentPeriodEnd
                      ).toLocaleDateString("en-AU")}`
                }`
              : `${redeemed?.label} Unlocked · Unlimited Access`}
          </span>
          {hasPaidSub ? (
            <Link
              href="/pricing#renewal"
              className="rounded-lg border border-highway/50 bg-slate-900/90 px-2.5 py-1 text-[11px] font-black text-green-300 hover:bg-slate-800"
            >
              Manage Renewal →
            </Link>
          ) : (
            <span className="font-mono text-[10px] text-slate-300">
              Code: {redeemed?.code}
            </span>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-lplate/40 bg-lplate/10 px-4 py-2 text-xs">
          <span className="inline-flex items-center gap-2 font-bold text-lplate">
            <Clock className="h-3.5 w-3.5" />
            <span>
              Trial Version:{" "}
              <strong className="font-mono text-sm">
                {formatCountdown(trial.remainingSec)}
              </strong>{" "}
              left · 60-min wait after 5 mins
            </span>
          </span>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 rounded-lg border border-lplate/40 bg-slate-900/90 px-2.5 py-1 text-[11px] font-black text-lplate hover:bg-slate-800"
          >
            <ShoppingCart className="h-3 w-3" />
            Order Plan / Redeem Code
          </Link>
        </div>
      )}

      {children}
    </div>
  );
}
