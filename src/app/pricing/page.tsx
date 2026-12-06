"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  GraduationCap,
  KeyRound,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { AU_STATE_LIST } from "@/data/states";
import { SEED_QUESTIONS } from "@/data/seedQuestions";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LocalDriveReadyState,
  SubscriptionCartItem,
  SubscriptionOrder,
} from "@/lib/storage";
import { Button } from "@/components/ui/Button";

const STUDENT_PLANS: Array<
  SubscriptionCartItem & {
    badge: string;
    highlight?: boolean;
    desc: string;
    features: string[];
  }
> = [
  {
    planId: "stu-monthly",
    role: "student",
    name: "Student Monthly Pro",
    priceAud: 9.99,
    billingCycle: "per month",
    badge: "FLEXIBLE MONTHLY",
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
    role: "student",
    name: "Test-Ready 3-Month Pass",
    priceAud: 24.99,
    billingCycle: "for 3 months",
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
    badge: string;
    highlight?: boolean;
    desc: string;
    features: string[];
  }
> = [
  {
    planId: "trn-solo",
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

function PricingContent() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "trainer" ? "trainer" : "student";

  const [tab, setTab] = useState<"student" | "trainer">(initialTab);
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);

  // Order cart checkout fields
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<SubscriptionOrder["paymentMethod"]>("PayID / Bank Transfer");
  const [orderNotes, setOrderNotes] = useState("");
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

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
    setMounted(true);
  }, [searchParams]);

  const isSignedIn = mounted && appState.authUser !== null;
  const cart = appState.subscriptionCart;
  const cartTotal = cart.reduce((sum, item) => sum + item.priceAud, 0);
  const activePlans = tab === "student" ? STUDENT_PLANS : TRAINER_PLANS;

  const handleAddToCart = (plan: SubscriptionCartItem) => {
    const next = driveReadyRepo.addToSubscriptionCart({
      planId: plan.planId,
      role: plan.role,
      name: plan.name,
      priceAud: plan.priceAud,
      billingCycle: plan.billingCycle,
    });
    setAppState(next);
    setOrderFeedback(`Added "${plan.name}" to your order cart.`);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const res = driveReadyRepo.submitSubscriptionOrder({
      customerName,
      customerEmail,
      paymentMethod,
      notes: orderNotes,
    });
    if (!res.ok) {
      setOrderFeedback(res.error ?? "Unable to submit order.");
      return;
    }
    setAppState(res.state);
    setOrderNotes("");
    setOrderFeedback(
      `Order ${res.order?.id} submitted (Pending Confirmation). Full access stays locked until payment confirmation or redeem code activation.`
    );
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
      {/* Compact Hero */}
      <section className="rounded-3xl border border-slate-800 bg-road-card p-6 text-center sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-lplate/40 bg-lplate/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-lplate">
          <Sparkles className="h-3.5 w-3.5" />
          5-Min Free Trial (Every 60 Mins) · Order Cart &amp; Redeem Code
        </span>
        <h1 className="mx-auto mt-3 max-w-3xl text-2xl font-black tracking-tight text-white sm:text-3xl">
          DriveReady AU Subscriptions — Full Theory Pool &amp; 2D Simulation
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
          Enjoy all functions free for <strong>5 minutes every 60 minutes</strong>{" "}
          in Trial Mode. To unlock unlimited access, add a plan to your{" "}
          <strong className="text-lplate">Order Cart</strong> for confirmation or
          enter your <strong className="text-green-300">Redeem Code</strong>{" "}
          below.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {!isSignedIn ? (
            <Link href="/login?mode=signup">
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
      </section>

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
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] font-black text-lplate">
                  {plan.highlight && <Crown className="h-3 w-3" />}
                  {plan.badge}
                </span>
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
                  variant={inCart ? "secondary" : tab === "trainer" ? "success" : "primary"}
                  className="w-full"
                  onClick={() => handleAddToCart(plan)}
                >
                  <ShoppingCart className="h-4 w-4" />
                  {inCart ? "Added to Order Cart ✓" : "Add to Order Cart"}
                </Button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Ordering Cart & Redeem Code Side-by-Side */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Subscription Ordering Cart (Requires Confirmation Before Unlock!) */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-road-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-lplate" />
              <h2 className="text-base font-black text-white">
                Subscription Order Cart ({cart.length})
              </h2>
            </div>
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-300">
              Manual Confirmation Required
            </span>
          </div>

          {orderFeedback && (
            <div className="rounded-xl border border-lplate/40 bg-lplate/10 px-3.5 py-2.5 text-xs font-bold text-lplate">
              {orderFeedback}
            </div>
          )}

          {cart.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-5 text-center text-xs text-slate-400">
              Your cart is empty. Click <strong>Add to Order Cart</strong> on
              any Student or Trainer plan above.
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
                        {item.role} · {item.billingCycle}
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
                  <span>Order Total (AUD)</span>
                  <span className="font-mono text-lplate">
                    A${cartTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSubmitOrder} className="space-y-3 pt-1">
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
                    placeholder="Email for Order Confirmation"
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(
                        e.target.value as SubscriptionOrder["paymentMethod"]
                      )
                    }
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value="PayID / Bank Transfer">
                      PayID / Bank Transfer
                    </option>
                    <option value="Card Invoice Request">
                      Card Invoice Request
                    </option>
                  </select>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Notes (optional)"
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
                <Button type="submit" variant="primary" className="w-full">
                  <Receipt className="h-4 w-4" />
                  Submit Order (Awaits Confirmation)
                </Button>
                <p className="text-[11px] text-slate-400">
                  Note: Submitting an order does not auto-unlock Pro features.
                  Once your order is confirmed, you&apos;ll receive a Redeem
                  Code to unlock full access immediately.
                </p>
              </form>
            </>
          )}

          {/* Pending Orders Receipt List */}
          {mounted && appState.subscriptionOrders.length > 0 && (
            <div className="border-t border-slate-800 pt-3">
              <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-400">
                Your Submitted Orders
              </p>
              <div className="space-y-2">
                {appState.subscriptionOrders.slice(0, 4).map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-black text-white">
                        {ord.id}
                      </span>
                      <span className="ml-2 text-slate-400">
                        {ord.items.map((i) => i.name).join(", ")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-lplate">
                        A${ord.totalAud.toFixed(2)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">
                        <Clock className="h-3 w-3" />
                        Pending Confirmation
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Redeem Code Box */}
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
                  Already confirmed? Enter your code to unlock full access
                </p>
              </div>
            </div>

            {mounted && appState.redeemedAccess ? (
              <div className="rounded-xl border border-highway/50 bg-highway/15 p-4 text-xs">
                <p className="flex items-center gap-1.5 font-black text-green-300">
                  <ShieldCheck className="h-4 w-4" />
                  Full Access Unlocked!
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

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-[11px] leading-relaxed text-slate-400">
            <strong className="text-slate-200">How Unlocking Works:</strong>
            <br />
            1. Try all functions free for 5 minutes (renews every 60 mins).
            <br />
            2. Add a plan to your Order Cart and submit for confirmation.
            <br />
            3. Enter your confirmed Redeem Code here to unlock unlimited access
            instantly.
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
          Loading Subscriptions...
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
