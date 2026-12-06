import type { Settings } from "@netlify/identity";

export function isLocalhostRuntime(): boolean {
  if (typeof window === "undefined") return true;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h.startsWith("192.168.");
}

export interface IdentityProviderStatus {
  checked: boolean;
  identityEnabled: boolean;
  googleEnabled: boolean;
  disableSignup: boolean;
  isLocalhost: boolean;
}

/**
 * Calls @netlify/identity getSettings() at startup to inspect real enabled providers.
 */
export async function fetchNetlifyIdentityStatus(): Promise<IdentityProviderStatus> {
  if (isLocalhostRuntime()) {
    return {
      checked: true,
      identityEnabled: false,
      googleEnabled: false,
      disableSignup: false,
      isLocalhost: true,
    };
  }
  try {
    const idMod = await import("@netlify/identity");
    const settings: Settings = await idMod.getSettings();
    return {
      checked: true,
      identityEnabled: true,
      googleEnabled: Boolean(settings.providers?.google),
      disableSignup: Boolean(settings.disableSignup),
      isLocalhost: false,
    };
  } catch {
    return {
      checked: true,
      identityEnabled: false,
      googleEnabled: false,
      disableSignup: false,
      isLocalhost: false,
    };
  }
}

/**
 * Starts real Google OAuth redirect via @netlify/identity oauthLogin('google').
 * Role (Student vs Driving Trainer) is resolved automatically by email address after callback.
 */
export async function startNetlifyGoogleOAuth(): Promise<{
  started: boolean;
  reason?: "localhost" | "identity-disabled" | "google-disabled" | "error";
}> {
  if (isLocalhostRuntime()) {
    return { started: false, reason: "localhost" };
  }
  try {
    const status = await fetchNetlifyIdentityStatus();
    if (!status.identityEnabled) {
      return { started: false, reason: "identity-disabled" };
    }
    if (!status.googleEnabled) {
      return { started: false, reason: "google-disabled" };
    }
    const idMod = await import("@netlify/identity");
    idMod.oauthLogin("google");
    return { started: true };
  } catch {
    return { started: false, reason: "error" };
  }
}

/**
 * Mandatory callback handler for Netlify Identity OAuth redirects.
 * Runs early in AuthGate on page load to complete Google OAuth sign-up / sign-in.
 */
export async function completeNetlifyAuthCallback(): Promise<{
  email: string;
  name: string;
  identityRoles?: string[];
} | null> {
  if (isLocalhostRuntime()) return null;
  try {
    const idMod = await import("@netlify/identity");
    const result = await idMod.handleAuthCallback();
    const user = result?.user ?? (await idMod.getUser());
    if (!user || !user.email) return null;
    const name =
      user.name ||
      (typeof user.userMetadata?.full_name === "string"
        ? user.userMetadata.full_name
        : "") ||
      user.email.split("@")[0] ||
      "Google User";
    return {
      email: user.email,
      name,
      identityRoles: user.roles,
    };
  } catch {
    return null;
  }
}

/**
 * Logs out of Netlify Identity (clears nf_jwt & nf_refresh cookies) when running on Netlify.
 */
export async function logoutNetlifyIdentity(): Promise<void> {
  if (isLocalhostRuntime()) return;
  try {
    const idMod = await import("@netlify/identity");
    await idMod.logout();
  } catch {
    // Ignore if Identity session wasn't active
  }
}
