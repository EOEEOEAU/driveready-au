"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Crown,
  ExternalLink,
  GraduationCap,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { AU_STATE_LIST } from "@/data/states";
import { SEED_QUESTIONS } from "@/data/seedQuestions";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  isSubscriptionEntitled,
  LocalDriveReadyState,
  SubscriptionCartItem,
} from "@/lib/storage";
import {
  detectApplePayEnvironment,
  requestRenewalUpdate,
  runApplePayCheckout,
  triggerIosManageSubscriptions,
  triggerIosRestorePurchases,
} from "@/lib/applePayClient";
import { Button } from "@/components/ui/Button";

function AppleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

const STUDENT_PLANS: Array<
  SubscriptionCartItem & {
    appleProductId: string;
    badge: string;
    highlight?: boolean;
    desc: string;
    features: string[];
  }
> = [
  {
    planId: "stu-monthly",
    appleProductId: "au.driveready.student.monthly",
    role: "student",
    name: "Student Monthly Pro",
    priceAud: 9.99,
    billingCycle: "per month",
    badge: "AUTO-RENEWING MONTHLY",
    desc: "Unlimited access to every AU theory question, official mock exam, AI study plan & 2D cockpit simulator.",
    features: [
      `Unlimited ${SEED_QUESTIONS.length}+ AU Theory Pool & Mocks`,
      "Unlimited 2D Windscreen Driving Sim & Turns",
      "Unlimited Hazard Perception Test (HPT)",
      "Webcam Head-Cam Mirror & Blind-Spot Sensor",
    ],
  },
  {
    planId: "stu-3month",
    appleProductId: "au.driveready.student.quarterly",
    role: "student",
    name: "Test-Ready 3-Month Pass",
    priceAud: 24.99,
    billingCycle: "every 3 months",
    badge: "BEST VALUE · SAVE 17%",
    highlight: true,
    desc: "Built to carry learners from zero knowledge all the way through passing their Theory & Practical test.",
    features: [
      "Everything in Student Monthly Pro",
      "All 10 Scenario Practice Pools + Red Flag Vault",
      "Full 4-Checkpoint PDA Road Mock + HPT",
      "Trainer Invite Link & Progress Sharing",
    ],
  },
];

const TRAINER_PLANS: Array<
  SubscriptionCartItem & {
    appleProductId: string;
    badge: string;
    highlight?: boolean;
    desc: string;
    features: string[];
  }
> = [
  {
    planId: "trn-solo",
    appleProductId: "au.driveready.trainer.monthly",
    role: "trainer",
    name: "Solo Instructor Pro",
    priceAud: 29,
    billingCycle: "per month",
    badge: "MOST POPULAR FOR TRAINERS",
    highlight: true,
    desc: "Manage unlimited students, bookings, official logbook CSV exports, and allocate 2D Sim access.",
    features: [
      "Unlimited Student Roster & Invite Links",
      "Allocate Unlimited 2D Sim to Students",
      "Lesson Bookings, Approvals & Payment Tracking",
      "Official Logbook Sign-Off + CSV Export",
    ],
  },
  {
    planId: "trn-school",
    appleProductId: "au.driveready.trainer.school.monthly",
    role: "trainer",
    name: "Driving School Team",
    priceAud: 79,
    billingCycle: "per month",
    badge: "UP TO 10 INSTRUCTORS",
    desc: "Built for Australian driving schools managing multiple accredited instructors and learners.",
    features: [
      "Everything in Solo Instructor Pro",
      "Up to 10 Accredited Instructor Seats",
      "Unlimited Student 2D Sim & Theory Allocations",
      "Priority AI Study Plan & School Support",
    ],
  },
];

const ALL_PLANS = [...STUDENT_PLANS, ...TRAINER_PLANS];

function PricingContent() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "trainer" ? "trainer" : "student";

  const [tab, setTab] = useState<"student" | "trainer">(initialTab);
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);
  const [isIosApp, setIsIosApp] = useState(false);

  // Order cart + Apple Pay checkout state
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [applePayBusy, setApplePayBusy] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Renewal management state
  const [renewalBusy, setRenewalBusy] = useState(false);
  const [renewalMsg, setRenewalMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [switchTargetPlanId, setSwitchTargetPlanId] = useState("");

  // Redeem code input
  const [redeemInput, setRedeemInput] = useState("");
  const [redeemFeedback, setRedeemFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setAppState(loaded);
    if (loaded.authUser) {
      setCustomerName(loaded.authUser.name);
      setCustomerEmail(loaded.authUser.email);
      if (!searchParams.get("tab") && loaded.authUser.role === "trainer") {
        setTab("trainer");
      }
    }
    const env = detectApplePayEnvironment();
    setIsIosApp(env.isIosAppShell);
    setMounted(true);

    const onSync = () => {
      setAppState(driveReadyRepo.getState());
    };
    window.addEventListener("driveready-state-change", onSync);
    return () => window.removeEventListener("driveready-state-change", onSync);
  }, [searchParams]);

  const isSignedIn = mounted && appState.authUser !== null;
  const cart = appState.subscriptionCart;
  const cartTotal = cart.reduce((sum, item) => sum + item.priceAud, 0);
  const activePlans = tab === "student" ? STUDENT_PLANS : TRAINER_PLANS;
  const activeSub = mounted ? appState.activeSubscription : null;
  const hasActiveSub = isSubscriptionEntitled(activeSub);

  const handleAddToCart = (plan: SubscriptionCartItem) => {
    const next = driveReadyRepo.addToSubscriptionCart({
      planId: plan.planId,
      role: plan.role,
      name: plan.name,
      priceAud: plan.priceAud,
      billingCycle: plan.billingCycle,
    });
    setAppState(next);
    setPaymentMessage({
      ok: true,
      text: `Added "${plan.name}" to your Apple Pay cart. Complete Apple Pay below to confirm & unlock immediately.`,
    });
  };

  const handleApplePayCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setPaymentMessage({ ok: false, text: "Add a plan to your cart first." });
      return;
    }
    setApplePayBusy(true);
    setPaymentMessage(null);
    try {
      const result = await runApplePayCheckout({
        planIds: cart.map((c) => c.planId),
        customerName: customerName || "DriveReady Customer",
        customerEmail: customerEmail || appState.authUser?.email || "",
        merchantLabel: `DriveReady AU — ${cart.map((c) => c.name).join(" + ")}`,
      });

      if (!result.ok || !result.subscription) {
        setPaymentMessage({
          ok: false,
          text:
            result.error ??
            "Apple Pay was not confirmed. Features remain locked until payment succeeds.",
        });
        return;
      }

      const nextState = driveReadyRepo.activateConfirmedApplePaySubscription({
        subscription: result.subscription,
        customerName,
        notes: orderNotes,
      });
      setAppState(nextState);
      setOrderNotes("");
      setPaymentMessage({
        ok: true,
        text: `✓ Apple Pay Confirmed (${result.subscription.transactionId}) — ${result.subscription.planName} features are now released! Manage auto-renewal below anytime.`,
      });
    } finally {
      setApplePayBusy(false);
    }
  };

  const handleRenewalAction = async (
    renewalAction: "cancel" | "resume" | "switch_plan",
    newPlanId?: string
  ) => {
    if (!activeSub) return;
    setRenewalBusy(true);
    setRenewalMsg(null);
    try {
      const res = await requestRenewalUpdate({
        entitlementToken: activeSub.entitlementToken,
        renewalAction,
        newPlanId,
      });
      if (!res.ok || !res.subscription) {
        setRenewalMsg({
          ok: false,
          text: res.error ?? "Unable to update renewal settings.",
        });
        return;
      }
      const nextState = driveReadyRepo.updateActiveSubscription(
        res.subscription
      );
      setAppState(nextState);
      if (renewalAction === "cancel") {
        setRenewalMsg({
          ok: true,
          text: `Auto-renewal turned OFF. You keep full access until ${new Date(
            res.subscription.currentPeriodEnd
          ).toLocaleDateString("en-AU")}.`,
        });
      } else if (renewalAction === "resume") {
        setRenewalMsg({
          ok: true,
          text: `Auto-renewal resumed! Next Apple Pay renewal on ${new Date(
            res.subscription.currentPeriodEnd
          ).toLocaleDateString("en-AU")}.`,
        });
      } else {
        setRenewalMsg({
          ok: true,
          text: `Switched plan to ${res.subscription.planName} (A$${res.subscription.priceAud.toFixed(
            2
          )} ${res.subscription.billingLabel}).`,
        });
        setSwitchTargetPlanId("");
      }
    } finally {
      setRenewalBusy(false);
    }
  };

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    const res = driveReadyRepo.redeemAccessCode(redeemInput);
    if (!res.ok) {
      setRedeemFeedback({ ok: false, text: res.error ?? "Invalid code." });
      return;
    }
    setAppState(res.state);
    setRedeemInput("");
    setRedeemFeedback({
      ok: true,
      text: `✓ Code accepted! ${res.redeemed?.label} is now unlocked across all functions.`,
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-4">
      {/* App Store Banner + Hero */}
      <section className="overflow-hidden rounded-3xl border border-slate-800 bg-road-card">
        <div className="relative h-44 w-full overflow-hidden border-b border-slate-800 sm:h-56">
          <img
            src="/app-store/AppStore-Banner-1920x1080.png"
            alt="DriveReady AU — Apple App Store Banner"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-road-card via-road-card/20 to-transparent" />
          <div className="absolute bottom-3 left-4 flex items-center gap-2.5 sm:left-6">
            <img
              src="/app-store/AppIcon-1024x1024.png"
              alt="DriveReady AU App Icon"
              className="h-12 w-12 rounded-2xl border border-slate-700 shadow-lg"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/80 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                <AppleMark className="h-3 w-3" />
                Apple Pay &amp; iOS App Store Ready
              </span>
              <p className="mt-0.5 text-xs font-bold text-slate-200">
                Instant Payment Confirmation · Self-Service Renewal Control
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 text-center sm:p-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-lplate/40 bg-lplate/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-lplate">
            <Sparkles className="h-3.5 w-3.5" />
            5-Min Free Trial (Every 60 Mins) · Apple Pay Instant Unlock
          </span>
          <h1 className="mx-auto mt-3 max-w-3xl text-2xl font-black tracking-tight text-white sm:text-3xl">
            DriveReady AU Subscriptions — Pay with Apple Pay
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Try every feature free for <strong>5 minutes every 60 minutes</strong>.
            Add a Student or Trainer plan to your cart, confirm with{" "}
            <strong className="text-white">Apple Pay</strong> (or iOS App Store
            In-App Purchase) to release full access immediately, and manage your
            auto-renewal anytime.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {!isSignedIn ? (
              <Link href="/login">
                <Button variant="primary" size="sm">
                  Start 5-Min Free Trial
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link
                href={appState.authUser?.role === "trainer" ? "/trainer" : "/"}
              >
                <Button variant="secondary" size="sm">
                  Back to Dashboard →
                </Button>
              </Link>
            )}
            <div className="flex flex-wrap gap-1">
              {AU_STATE_LIST.map((st) => (
                <span
                  key={st.code}
                  className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-400"
                >
                  {st.code}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Active Subscription & Renewal Management Panel */}
      {mounted && hasActiveSub && activeSub && (
        <section
          id="renewal"
          className="rounded-2xl border-2 border-highway/60 bg-road-card p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-highway px-2.5 py-0.5 text-[10px] font-black uppercase text-white">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Payment Confirmed · Features Released
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-black px-2.5 py-0.5 text-[10px] font-black text-white">
                  <AppleMark className="h-3 w-3" />
                  {activeSub.channel === "apple_app_store_iap"
                    ? "Apple App Store Subscription"
                    : "Apple Pay"}
                </span>
              </div>
              <h2 className="pt-1 text-xl font-black text-white">
                {activeSub.planName} — A${activeSub.priceAud.toFixed(2)}{" "}
                <span className="text-xs font-normal text-slate-400">
                  {activeSub.billingLabel}
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                <Calendar className="mr-1 inline h-3.5 w-3.5 text-lplate" />
                {activeSub.autoRenew ? (
                  <>
                    Auto-Renewal:{" "}
                    <strong className="text-green-400">ON</strong> · Next billing
                    date:{" "}
                    <strong className="text-white">
                      {new Date(activeSub.currentPeriodEnd).toLocaleDateString(
                        "en-AU",
                        { dateStyle: "medium" }
                      )}
                    </strong>
                  </>
                ) : (
                  <>
                    Auto-Renewal:{" "}
                    <strong className="text-amber-300">CANCELLED</strong> · Full
                    access remains active until{" "}
                    <strong className="text-white">
                      {new Date(activeSub.currentPeriodEnd).toLocaleDateString(
                        "en-AU",
                        { dateStyle: "medium" }
                      )}
                    </strong>
                  </>
                )}
              </p>
              <p className="font-mono text-[11px] text-slate-400">
                Receipt ID: {activeSub.transactionId} · Product:{" "}
                {activeSub.appleProductId}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeSub.autoRenew ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={renewalBusy}
                  onClick={() => handleRenewalAction("cancel")}
                >
                  Cancel Auto-Renewal
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="success"
                  size="sm"
                  disabled={renewalBusy}
                  onClick={() => handleRenewalAction("resume")}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Resume Auto-Renewal
                </Button>
              )}

              {isIosApp ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => triggerIosManageSubscriptions()}
                >
                  <AppleMark className="h-3.5 w-3.5" />
                  Apple Settings
                </Button>
              ) : (
                <a
                  href="https://apps.apple.com/account/subscriptions"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-slate-500 hover:text-white"
                >
                  <AppleMark className="h-3.5 w-3.5" />
                  Apple Subscriptions
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Switch Plan Control */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
            <span className="text-xs font-bold text-slate-300">
              Change Plan:
            </span>
            <select
              value={switchTargetPlanId}
              onChange={(e) => setSwitchTargetPlanId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
            >
              <option value="">Select another Student or Trainer plan...</option>
              {ALL_PLANS.filter((p) => p.planId !== activeSub.planId).map(
                (p) => (
                  <option key={p.planId} value={p.planId}>
                    {p.name} — A${p.priceAud.toFixed(2)} {p.billingCycle}
                  </option>
                )
              )}
            </select>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!switchTargetPlanId || renewalBusy}
              onClick={() =>
                handleRenewalAction("switch_plan", switchTargetPlanId)
              }
            >
              Update Renewal Plan
            </Button>
          </div>

          {renewalMsg && (
            <p
              className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                renewalMsg.ok
                  ? "border-highway/50 bg-highway/15 text-green-300"
                  : "border-pplate/50 bg-pplate/15 text-rose-300"
              }`}
            >
              {renewalMsg.text}
            </p>
          )}
        </section>
      )}

      {/* Role Switcher */}
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-road-card p-1.5">
        <button
          type="button"
          onClick={() => setTab("student")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
            tab === "student"
              ? "bg-lplate text-slate-950 shadow-glowYellow"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          Student Plans
        </button>
        <button
          type="button"
          onClick={() => setTab("trainer")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
            tab === "trainer"
              ? "bg-highway text-white shadow-glowGreen"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Users className="h-4 w-4" />
          Trainer Plans
        </button>
      </div>

      {/* Plan Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {activePlans.map((plan) => {
          const inCart = cart.some((c) => c.planId === plan.planId);
          const isCurrent = activeSub?.planId === plan.planId && hasActiveSub;
          return (
            <div
              key={plan.planId}
              className={`flex flex-col justify-between rounded-2xl border-2 p-6 ${
                plan.highlight
                  ? tab === "trainer"
                    ? "border-highway bg-highway/10"
                    : "border-lplate bg-lplate/10"
                  : "border-slate-800 bg-road-card"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] font-black text-lplate">
                    {plan.highlight && <Crown className="h-3 w-3" />}
                    {plan.badge}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {plan.appleProductId}
                  </span>
                </div>
                <h2 className="mt-2.5 text-lg font-black text-white">
                  {plan.name}
                </h2>
                <p className="mt-1 font-mono text-3xl font-black text-white">
                  A${plan.priceAud.toFixed(2)}
                  <span className="ml-1 text-xs font-normal text-slate-400">
                    {plan.billingCycle}
                  </span>
                </p>
                <p className="mt-2 text-xs text-slate-300">{plan.desc}</p>
                <ul className="mt-4 space-y-2 text-xs text-slate-200">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5">
                <Button
                  variant={
                    isCurrent
                      ? "success"
                      : inCart
                      ? "secondary"
                      : tab === "trainer"
                      ? "success"
                      : "primary"
                  }
                  className="w-full"
                  disabled={isCurrent}
                  onClick={() => handleAddToCart(plan)}
                >
                  <ShoppingCart className="h-4 w-4" />
                  {isCurrent
                    ? "Active Plan ✓"
                    : inCart
                    ? "In Apple Pay Cart ✓"
                    : "Add to Apple Pay Cart"}
                </Button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Apple Pay Order Cart + Redeem Code Side-by-Side */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Apple Pay Checkout Cart */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-road-card p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-lplate" />
              <h2 className="text-base font-black text-white">
                Apple Pay Order Cart ({cart.length})
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-black px-2.5 py-1 text-[10px] font-black text-white">
              <AppleMark className="h-3 w-3" />
              Pay Only · Instant Release on Confirmation
            </span>
          </div>

          {paymentMessage && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                paymentMessage.ok
                  ? "border-highway/50 bg-highway/15 text-green-300"
                  : "border-pplate/50 bg-pplate/15 text-rose-300"
              }`}
            >
              {paymentMessage.text}
            </div>
          )}

          {cart.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-5 text-center text-xs text-slate-400">
              Your cart is empty. Click <strong>Add to Apple Pay Cart</strong>{" "}
              on any Student or Trainer subscription above.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                {cart.map((item) => (
                  <div
                    key={item.planId}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{item.name}</p>
                      <p className="text-[10px] uppercase text-slate-400">
                        {item.role} · {item.billingCycle} · Auto-renewable
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-lplate">
                        A${item.priceAud.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAppState(
                            driveReadyRepo.removeFromSubscriptionCart(
                              item.planId
                            )
                          )
                        }
                        className="text-slate-500 hover:text-rose-400"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-sm font-black text-white">
                  <span>Apple Pay Total (AUD)</span>
                  <span className="font-mono text-lplate">
                    A${cartTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <form onSubmit={handleApplePayCheckout} className="space-y-3 pt-1">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Apple Pay Receipt Email"
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Optional note (e.g. Driving School name)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />

                {/* Official-Style Apple Pay Button */}
                <button
                  type="submit"
                  disabled={applePayBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-black px-5 py-3.5 text-sm font-black text-white shadow-lg transition-all hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <AppleMark className="h-5 w-5" />
                  <span>
                    {applePayBusy
                      ? "Confirming Apple Pay Payment..."
                      : `Pay A$${cartTotal.toFixed(2)} with Apple Pay`}
                  </span>
                </button>

                <p className="text-[11px] leading-relaxed text-slate-400">
                  Features remain locked until Apple Pay confirms your
                  transaction on our server. Auto-renews each billing period —
                  cancel or switch plans anytime in{" "}
                  <strong className="text-slate-200">Manage Renewal</strong> or
                  Apple Account Settings.
                </p>
              </form>
            </>
          )}

          {/* Confirmed Orders & Receipts */}
          {mounted && appState.subscriptionOrders.length > 0 && (
            <div className="border-t border-slate-800 pt-3">
              <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-400">
                Apple Pay Receipts &amp; Orders
              </p>
              <div className="space-y-2">
                {appState.subscriptionOrders.slice(0, 4).map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-black text-white">
                        {ord.transactionId ?? ord.id}
                      </span>
                      <span className="ml-2 text-slate-400">
                        {ord.items.map((i) => i.name).join(", ")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-lplate">
                        A${ord.totalAud.toFixed(2)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          ord.status === "confirmed"
                            ? "bg-highway/25 text-green-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {ord.status === "confirmed"
                          ? "Apple Pay Confirmed"
                          : "Pending"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Redeem Code + iOS App Store Restore */}
        <div className="flex flex-col justify-between space-y-4 rounded-2xl border-2 border-highway/50 bg-road-card p-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-highway/20 p-2 text-green-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-white">
                  Redeem Access Code
                </h2>
                <p className="text-[11px] text-slate-400">
                  Have a voucher or trainer code? Unlock full access immediately
                </p>
              </div>
            </div>

            {mounted && appState.redeemedAccess ? (
              <div className="rounded-xl border border-highway/50 bg-highway/15 p-4 text-xs">
                <p className="flex items-center gap-1.5 font-black text-green-300">
                  <ShieldCheck className="h-4 w-4" />
                  Redeem Code Unlocked!
                </p>
                <p className="mt-1 text-slate-200">
                  Plan: <strong>{appState.redeemedAccess.label}</strong>
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                  Code: {appState.redeemedAccess.code}
                </p>
              </div>
            ) : (
              <form onSubmit={handleRedeem} className="space-y-3">
                <input
                  type="text"
                  required
                  value={redeemInput}
                  onChange={(e) => setRedeemInput(e.target.value)}
                  placeholder="Enter code (e.g. DRAU-STU-XXXX-XXXX)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-xs uppercase text-white placeholder:text-slate-500 focus:border-highway focus:outline-none"
                />
                <Button type="submit" variant="success" className="w-full">
                  <KeyRound className="h-4 w-4" />
                  Redeem &amp; Unlock Full Features
                </Button>
              </form>
            )}

            {redeemFeedback && (
              <p
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  redeemFeedback.ok
                    ? "border-highway/50 bg-highway/15 text-green-300"
                    : "border-pplate/50 bg-pplate/15 text-rose-300"
                }`}
              >
                {redeemFeedback.text}
              </p>
            )}
          </div>

          {/* Apple App Store Subscription Compliance & Restore Box */}
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-[11px] leading-relaxed text-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-black text-white">
                <Smartphone className="h-3.5 w-3.5 text-lplate" />
                iOS App Store Subscription
              </span>
              {isIosApp && (
                <button
                  type="button"
                  onClick={() => triggerIosRestorePurchases()}
                  className="font-bold text-lplate hover:underline"
                >
                  Restore Purchases
                </button>
              )}
            </div>
            <p className="text-slate-400">
              Payment is charged to your Apple Pay / Apple Account upon
              confirmation. Subscriptions automatically renew unless cancelled
              at least 24 hours before the end of the current period. Manage or
              cancel anytime above or in Apple Account Settings.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading Apple Pay Subscriptions...
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
