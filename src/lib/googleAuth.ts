import { UserRole } from "./storage";

const PENDING_GOOGLE_ROLE_KEY = "driveready_pending_google_role";

export function savePendingGoogleRole(role: UserRole): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PENDING_GOOGLE_ROLE_KEY, role);
  } catch {
    // ignore
  }
}

export function consumePendingGoogleRole(): UserRole {
  if (typeof window === "undefined") return "student";
  try {
    const val = window.sessionStorage.getItem(PENDING_GOOGLE_ROLE_KEY);
    window.sessionStorage.removeItem(PENDING_GOOGLE_ROLE_KEY);
    return val === "trainer" ? "trainer" : "student";
  } catch {
    return "student";
  }
}

export function isLocalhostRuntime(): boolean {
  if (typeof window === "undefined") return true;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h.startsWith("192.168.");
}

/**
 * Checks whether Netlify Identity with Google external provider is enabled
 * on the current deployed Netlify site (never runs on localhost).
 */
export async function checkNetlifyGoogleAvailable(): Promise<boolean> {
  if (isLocalhostRuntime()) return false;
  try {
    const idMod = await import("@netlify/identity");
    const settings = (await idMod.getSettings()) as {
      external?: { google?: boolean };
    };
    return Boolean(settings?.external?.google);
  } catch {
    return false;
  }
}

/**
 * Starts Netlify Identity Google OAuth redirect when available on Netlify.
 * Returns true if browser redirect started, false if caller should show local Google sign-in modal.
 */
export async function startNetlifyGoogleOAuth(role: UserRole): Promise<boolean> {
  if (isLocalhostRuntime()) return false;
  try {
    const available = await checkNetlifyGoogleAvailable();
    if (!available) return false;
    savePendingGoogleRole(role);
    const idMod = await import("@netlify/identity");
    await idMod.oauthLogin("google");
    return true;
  } catch {
    return false;
  }
}

/**
 * Mandatory callback handler for Netlify Identity OAuth redirects.
 * Call on landing/app mount to complete Google OAuth sign-in.
 */
export async function completeNetlifyAuthCallback(): Promise<{
  email: string;
  name: string;
  role: UserRole;
} | null> {
  if (isLocalhostRuntime()) return null;
  try {
    const idMod = await import("@netlify/identity");
    const result = await idMod.handleAuthCallback();
    const user = result?.user ?? (await idMod.getUser());
    if (!user || !user.email) return null;
    const meta = (user as { user_metadata?: { full_name?: string } })
      .user_metadata;
    const name = meta?.full_name || user.email.split("@")[0] || "Google User";
    const role = consumePendingGoogleRole();
    return { email: user.email, name, role };
  } catch {
    return null;
  }
}
