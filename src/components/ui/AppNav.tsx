"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  CarFront,
  Crown,
  Gauge,
  GraduationCap,
  Link2,
  LogIn,
  LogOut,
  Sprout,
  Users,
} from "lucide-react";
import { AuthUser, driveReadyRepo } from "@/lib/storage";
import { logoutNetlifyIdentity } from "@/lib/googleAuth";

const STUDENT_NAV = [
  { href: "/", label: "Dashboard", icon: Gauge, match: (p: string) => p === "/" },
  {
    href: "/study-plan",
    label: "Study Plan",
    icon: Sprout,
    match: (p: string) => p.startsWith("/study-plan"),
  },
  {
    href: "/quiz/mock",
    label: "Theory Pool",
    icon: GraduationCap,
    match: (p: string) => p.startsWith("/quiz"),
  },
  {
    href: "/simulator",
    label: "2D Sim",
    icon: CarFront,
    match: (p: string) => p.startsWith("/simulator"),
  },
  {
    href: "/my-trainer",
    label: "My Trainer",
    icon: Link2,
    match: (p: string) => p.startsWith("/my-trainer") || p.startsWith("/lessons"),
  },
];

const TRAINER_NAV = [
  {
    href: "/trainer",
    label: "Trainer Portal",
    icon: Users,
    match: (p: string) => p.startsWith("/trainer"),
  },
  {
    href: "/quiz/practice",
    label: "Theory Pool",
    icon: GraduationCap,
    match: (p: string) => p.startsWith("/quiz"),
  },
  {
    href: "/simulator",
    label: "2D Sim",
    icon: CarFront,
    match: (p: string) => p.startsWith("/simulator"),
  },
];

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      setAuthUser(driveReadyRepo.getState().authUser);
    };
    syncAuth();
    setMounted(true);
    window.addEventListener("driveready-state-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("driveready-state-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  const isSignedIn = mounted && authUser !== null;
  const isTrainer = isSignedIn && authUser.role === "trainer";
  const navItems = isTrainer ? TRAINER_NAV : STUDENT_NAV;
  const homeHref = isSignedIn ? (isTrainer ? "/trainer" : "/") : "/login";

  const handleLogout = async () => {
    await logoutNetlifyIdentity();
    driveReadyRepo.logout();
    setAuthUser(null);
    router.replace("/login");
  };

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-road-bg/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href={homeHref} className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-950 bg-lplate font-black text-2xl text-slate-950 shadow-glowYellow transition-transform group-hover:scale-105">
              L
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-black tracking-tight text-white">
                  DriveReady
                </span>
                <span className="rounded bg-lplate px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                  AU
                </span>
              </div>
              <p className="hidden text-[11px] font-medium text-slate-400 sm:block">
                {!isSignedIn
                  ? "Australian Learner & Driving Trainer Platform"
                  : isTrainer
                  ? "Driving Trainer Management Portal"
                  : "AI Study Plan · Theory Pool · 2D Sim"}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation — ONLY visible once signed in! */}
          {isSignedIn && (
            <nav className="hidden items-center gap-1 lg:flex">
              {navItems.map((item) => {
                const active = item.match(pathname);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                      active
                        ? isTrainer
                          ? "bg-highway text-white shadow-glowGreen"
                          : "bg-lplate text-slate-950 shadow-glowYellow"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right Auth Pill + Guide & Plans Links */}
          <div className="flex items-center gap-2">
            <Link
              href="/guide"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                pathname.startsWith("/guide")
                  ? "border-lplate bg-lplate/20 text-lplate"
                  : "border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500 hover:text-white"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Guide</span>
            </Link>

            <Link
              href={isTrainer ? "/pricing?tab=trainer" : "/pricing"}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                pathname.startsWith("/pricing")
                  ? "border-lplate bg-lplate/20 text-lplate"
                  : "border-slate-700 bg-slate-900 text-amber-300 hover:border-lplate/50"
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>Plans</span>
            </Link>

            {isSignedIn ? (
              <>
                <span
                  className={`hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold sm:inline-flex ${
                    authUser.role === "trainer"
                      ? "border-highway/50 bg-highway/15 text-green-300"
                      : "border-lplate/40 bg-lplate/10 text-lplate"
                  }`}
                >
                  {authUser.role === "trainer" ? "Trainer" : "Student"} ·{" "}
                  {authUser.name.split(" ")[0]}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 hover:border-slate-500 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-lplate/50 bg-lplate/15 px-3.5 py-1.5 text-xs font-black text-lplate hover:bg-lplate/25"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign Up / Log In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar — ONLY visible once signed in! */}
      {isSignedIn && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800 bg-road-bg/95 backdrop-blur-md lg:hidden">
          <div
            className={`mx-auto grid max-w-lg px-1.5 py-2 ${
              isTrainer ? "grid-cols-3" : "grid-cols-5"
            }`}
          >
            {navItems.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-colors ${
                    active ? "text-lplate" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <div
                    className={`rounded-lg p-1.5 ${
                      active ? "bg-lplate/15" : "bg-transparent"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
