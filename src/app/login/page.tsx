"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Crown,
  GraduationCap,
  LogIn,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { AU_STATE_LIST, SpecificAUState } from "@/data/states";
import { driveReadyRepo, KnowledgeLevel, UserRole } from "@/lib/storage";
import { startNetlifyGoogleOAuth } from "@/lib/googleAuth";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

function GoogleLogo() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole: UserRole =
    searchParams.get("role") === "trainer" ? "trainer" : "student";
  const initialMode =
    searchParams.get("mode") === "signup" ? "signup" : "login";
  const nextPath = searchParams.get("next");

  const [role, setRole] = useState<UserRole>(initialRole);
  const [authMode, setAuthMode] = useState<"login" | "signup">(initialMode);

  // Email/password state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Google Sign-In state
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleName, setGoogleName] = useState("");

  // Student Sign Up options
  const [studentState, setStudentState] = useState<SpecificAUState>("WA");
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>("zero");

  // Trainer Sign Up options
  const [trainerLicence, setTrainerLicence] = useState("WA-DI-48291");

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setStudentState(loaded.selectedState);
  }, []);

  const routeAfterAuth = (userRole: UserRole, level?: KnowledgeLevel) => {
    if (
      nextPath &&
      nextPath.startsWith("/") &&
      !nextPath.startsWith("/login")
    ) {
      if (userRole === "trainer" || !nextPath.startsWith("/trainer")) {
        router.replace(nextPath);
        return;
      }
    }
    if (userRole === "trainer") {
      router.replace("/trainer");
    } else if (authMode === "signup" && level === "zero") {
      router.replace("/study-plan");
    } else {
      router.replace("/");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (authMode === "signup") {
      const res = driveReadyRepo.signUpAccount({
        role,
        name,
        email,
        password,
        stateCode: studentState,
        knowledgeLevel,
        instructorLicenceNo: trainerLicence,
      });
      if (!res.ok) {
        setErrorMsg(res.error ?? "Unable to create account.");
        return;
      }
      routeAfterAuth(role, knowledgeLevel);
    } else {
      const res = driveReadyRepo.loginWithCredentials(role, email, password);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Invalid email or password.");
        return;
      }
      routeAfterAuth(role, res.state.authUser?.knowledgeLevel);
    }
  };

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    setGoogleBusy(true);
    try {
      // Uses real @netlify/identity Google OAuth when deployed on Netlify with Identity enabled
      const redirected = await startNetlifyGoogleOAuth(role);
      if (!redirected) {
        setGoogleEmail("");
        setGoogleName("");
        setGoogleModalOpen(true);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleConfirmGoogleModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleEmail.trim()) return;
    driveReadyRepo.loginOrSignUpWithGoogle({
      role,
      name: googleName.trim() || googleEmail.split("@")[0],
      email: googleEmail.trim(),
      stateCode: studentState,
      knowledgeLevel,
      instructorLicenceNo: trainerLicence,
    });
    setGoogleModalOpen(false);
    routeAfterAuth(role, knowledgeLevel);
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-slate-950 bg-lplate text-2xl font-black text-slate-950 shadow-glowYellow">
          L
        </div>
        <h1 className="mt-3 text-2xl font-black tracking-tight text-white">
          Welcome to DriveReady AU
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Start your 5-min free trial · Full AU Theory Pool &amp; 2D Driving Sim
        </p>
      </div>

      {/* Role Selector: Student vs Trainer */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-road-card p-1.5">
        <button
          type="button"
          onClick={() => {
            setRole("student");
            setErrorMsg(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
            role === "student"
              ? "bg-lplate text-slate-950 shadow-glowYellow"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          Student
        </button>
        <button
          type="button"
          onClick={() => {
            setRole("trainer");
            setErrorMsg(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition-all sm:text-sm ${
            role === "trainer"
              ? "bg-highway text-white shadow-glowGreen"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Users className="h-4 w-4" />
          Driving Trainer
        </button>
      </div>

      {/* Auth Card */}
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-road-card p-5 sm:p-6">
        {/* Log In vs Sign Up Tabs */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all ${
              authMode === "login"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("signup");
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all ${
              authMode === "signup"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Sign Up
          </button>
        </div>

        {/* Continue with Google Button */}
        <button
          type="button"
          disabled={googleBusy}
          onClick={handleGoogleClick}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-600 bg-white px-4 py-2.5 text-xs font-black text-slate-900 shadow-sm transition-all hover:bg-slate-100 disabled:opacity-60"
        >
          <GoogleLogo />
          <span>
            {googleBusy
              ? "Connecting to Google..."
              : `${
                  authMode === "signup" ? "Sign up" : "Sign in"
                } with Google (${role === "trainer" ? "Trainer" : "Student"})`}
          </span>
        </button>

        <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <div className="h-px flex-1 bg-slate-800" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        {role === "trainer" && (
          <div className="flex items-center gap-2 rounded-xl border border-highway/30 bg-highway/10 px-3 py-2 text-[11px] text-green-300">
            <ShieldCheck className="h-4 w-4 flex-shrink-0" />
            <span>
              Includes 5-min free Trainer Portal trial · Manage students,
              bookings, logbooks &amp; 2D Sim allocation.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {authMode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  role === "trainer" ? "e.g. Sarah Mitchell" : "e.g. Chloe Nguyen"
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-lplate focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-lplate focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password (min 4 chars)"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-lplate focus:outline-none"
            />
          </div>

          {authMode === "signup" && role === "student" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  Australian State
                </label>
                <select
                  value={studentState}
                  onChange={(e) =>
                    setStudentState(e.target.value as SpecificAUState)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-lplate focus:outline-none"
                >
                  {AU_STATE_LIST.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.code} — {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  Starting Knowledge Level
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "zero", label: "🌱 Zero" },
                      { id: "some-theory", label: "📘 Basics" },
                      { id: "ready-for-test", label: "🏁 Test" },
                    ] as Array<{ id: KnowledgeLevel; label: string }>
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setKnowledgeLevel(lvl.id)}
                      className={`rounded-xl border-2 py-2 text-xs font-black ${
                        knowledgeLevel === lvl.id
                          ? "border-lplate bg-lplate/15 text-lplate"
                          : "border-slate-800 bg-slate-900 text-slate-300"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {authMode === "signup" && role === "trainer" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Driving Instructor Licence No.
              </label>
              <input
                type="text"
                required
                value={trainerLicence}
                onChange={(e) => setTrainerLicence(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-white focus:border-highway focus:outline-none"
              />
            </div>
          )}

          {errorMsg && (
            <p className="rounded-xl border border-pplate/50 bg-pplate/15 px-3 py-2 text-xs font-semibold text-rose-300">
              {errorMsg}
            </p>
          )}

          <Button
            type="submit"
            variant={role === "trainer" ? "success" : "primary"}
            size="lg"
            className="w-full"
          >
            {authMode === "signup"
              ? `Create ${role === "trainer" ? "Trainer" : "Student"} Account`
              : `Log In as ${role === "trainer" ? "Trainer" : "Student"}`}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </div>

      {/* Link to Public Subscription Landing Page */}
      <div className="text-center">
        <Link
          href="/pricing"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-lplate hover:underline"
        >
          <Crown className="h-3.5 w-3.5" />
          View Student &amp; Trainer Subscription Plans (Full Theory + 2D Sim) →
        </Link>
      </div>

      {/* Google Account Sign-In Modal (Local Dev / Pre-Identity Setup) */}
      <Modal
        open={googleModalOpen}
        onClose={() => setGoogleModalOpen(false)}
        title={`Continue with Google (${role === "trainer" ? "Trainer" : "Student"})`}
      >
        <form onSubmit={handleConfirmGoogleModal} className="space-y-3.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-300">
            <GoogleLogo />
            <span>
              Choose or enter your Google account to{" "}
              {authMode === "signup" ? "sign up" : "sign in"} as a{" "}
              <strong className="text-white">{role}</strong>.
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Google Name
            </label>
            <input
              type="text"
              required
              value={googleName}
              onChange={(e) => setGoogleName(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-300">
              Google Email
            </label>
            <input
              type="email"
              required
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              placeholder="yourname@gmail.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>

          <Button type="submit" variant="primary" className="w-full">
            Continue with Google Account →
          </Button>
        </form>
      </Modal>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading Login...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
