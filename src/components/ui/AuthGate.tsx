"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthUser, driveReadyRepo } from "@/lib/storage";
import { completeNetlifyAuthCallback } from "@/lib/googleAuth";

const PUBLIC_PATHS = ["/login", "/pricing"];

export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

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
        setChecked(true);
        if (pathname === "/login") {
          router.replace(oauthUser.role === "trainer" ? "/trainer" : "/");
        }
        return;
      }

      const user = driveReadyRepo.getState().authUser;
      setAuthUser(user);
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

  return <>{children}</>;
}
