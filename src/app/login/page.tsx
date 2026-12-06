"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Crown,
  ExternalLink,
  GraduationCap,
  LogIn,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { AU_STATE_LIST, SpecificAUState } from "@/data/states";
import { driveReadyRepo, KnowledgeLevel, UserRole } from "@/lib/storage";
import {
  fetchNetlifyIdentityStatus,
  IdentityProviderStatus,
  startNetlifyGoogleOAuth,
} from "@/lib/googleAuth";
import { Button } from "@/components/ui/Button";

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

  // Real Netlify Identity Google OAuth status (queried via getSettings())
  const [identityStatus, setIdentityStatus] = useState<IdentityProviderStatus>({
    checked: false,
    identityEnabled: false,
    googleEnabled: false,
    disableSignup: false,
    isLocalhost: false,
  });
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  // Student Sign Up options
  const [studentState, setStudentState] = useState<SpecificAUState>("WA");
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>("zero");

  // Trainer Sign Up options
  const [trainerLicence, setTrainerLicence] = useState("WA-DI-48291");

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setStudentState(loaded.selectedState);
    fetchNetlifyIdentityStatus().then((st) => setIdentityStatus(st));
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
    setGoogleNotice(null);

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
    setGoogleNotice(null);
    setGoogleBusy(true);
    try {
      const res = await startNetlifyGoogleOAuth(role);
      if (!res.started) {
        if (res.reason === "localhost") {
          setGoogleNotice(
            "Real Google OAuth via Netlify Identity runs on https://drivereadyau.netlify.app (Netlify Identity does not run on localhost)."
          );
        } else if (res.reason === "identity-disabled") {
          setGoogleNotice(
            "Netlify Identity is not enabled yet. Enable Identity & Google External Provider in your Netlify project dashboard."
          );
        } else if (res.reason === "google-disabled") {
          setGoogleNotice(
            "Google external provider is not enabled yet in Netlify Identity settings."
          );
        } else {
          setGoogleNotice(
            "Unable to start Google OAuth right now. Check Netlify Identity settings or sign in with email below."
          );
        }
      }
    } finally {
      setGoogleBusy(false);
    }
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

        {/* Real Google OAuth Button (powered by @netlify/identity) */}
        <button
          type="button"
          disabled={googleBusy}
          onClick={handleGoogleClick}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-600 bg-white px-4 py-2.5 text-xs font-black text-slate-900 shadow-sm transition-all hover:bg-slate-100 disabled:opacity-60"
        >
          <GoogleLogo />
          <span>
            {googleBusy
              ? "Redirecting to Google..."
              : `${
                  authMode === "signup" ? "Sign up" : "Sign in"
                } with Google (${role === "trainer" ? "Trainer" : "Student"})`}
          </span>
        </button>

        {identityStatus.checked &&
          identityStatus.googleEnabled && (
            <p className="text-center text-[10px] font-semibold text-green-400">
              ✓ Google OAuth active via Netlify Identity
            </p>
          )}

        {googleNotice && (
          <div className="rounded-xl border border-lplate/40 bg-lplate/10 p-3 text-[11px] leading-relaxed text-lplate">
            <p>{googleNotice}</p>
            {!identityStatus.isLocalhost && (
              <a
                href="https://app.netlify.com/projects/drivereadyau/identity"
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 font-bold underline"
              >
                Open Netlify Identity Settings
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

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
