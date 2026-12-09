"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthUser, driveReadyRepo, getSupabaseClient } from "@/lib/storage";
import { logoutNetlifyIdentity } from "@/lib/googleAuth";

export default function AccountPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { setUser(driveReadyRepo.getState().authUser); }, []);

  async function finishDeletion(authorizationCode?: string, appleUserId?: string) {
    try {
      const supabase = getSupabaseClient();
      const cloudSession = supabase ? (await supabase.auth.getSession()).data.session : null;
      if (user?.provider !== "demo") {
        const response = await fetch("/.netlify/functions/delete-account", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ authorizationCode, appleUserId, supabaseAccessToken: cloudSession?.access_token }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Account deletion failed. Your local data has been kept so you can retry.");
      }
      await supabase?.auth.signOut();
      await logoutNetlifyIdentity();
      driveReadyRepo.clearAccountData();
      setUser(null);
      setMessage("Your account and this device's learning data have been deleted. Apple subscriptions must be cancelled separately in Settings → Apple Account → Subscriptions.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to delete account. Please try again.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    const bridge = window as unknown as Record<string, unknown>;
    bridge.__drivereadyAccountDeletionCallback = (payload: { authorizationCode?: string; userId?: string; error?: string }) => {
      if (payload.error) { setMessage(payload.error); setBusy(false); return; }
      if (!payload.authorizationCode || payload.userId !== user?.appleUserId) {
        setMessage("Please sign in with the Apple Account used to create this account."); setBusy(false); return;
      }
      void finishDeletion(payload.authorizationCode, payload.userId);
    };
    return () => { delete bridge.__drivereadyAccountDeletionCallback; };
    // The callback must use the current authenticated profile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  function deleteAccount() {
    setBusy(true); setMessage("");
    if (user?.provider === "apple") {
      const handler = (window as unknown as { webkit?: { messageHandlers?: { appleAuth?: { postMessage: (value: unknown) => void } } } }).webkit?.messageHandlers?.appleAuth;
      if (!handler || !user.appleUserId) { setMessage("Sign out, then sign in with Apple again in the updated iOS app before deleting your account."); setBusy(false); return; }
      handler.postMessage({ action: "deleteAccount", userId: user.appleUserId });
    } else { void finishDeletion(); }
  }

  return <main className="mx-auto max-w-lg space-y-5 rounded-2xl border border-slate-700 p-6 text-slate-200">
    <h1 className="text-2xl font-bold text-white">Account and data</h1>
    {user ? <>
      <p>{user.provider === "demo" ? "Sample workspace — no online account" : user.email}</p>
      <p>Delete your account, profile and learning records. This cannot be undone. For Apple sign-in, you will confirm your identity before authorization is revoked. If deletion fails, data is kept so you can retry.</p>
      <p>Deleting your account does not cancel an Apple subscription. <a className="underline" href="https://apps.apple.com/account/subscriptions">Manage or cancel subscriptions</a> separately.</p>
      <label className="flex gap-3"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />I understand that deletion is permanent.</label>
      <button disabled={!confirmed || busy} onClick={deleteAccount} className="rounded-xl bg-red-700 px-4 py-3 font-bold disabled:opacity-40">{busy ? "Deleting…" : user.provider === "demo" ? "Delete sample data" : "Delete my account"}</button>
    </> : <Link className="underline" href="/login">Go to sign in</Link>}
    {message && <p role="status" className="rounded-xl border border-slate-600 p-4">{message}</p>}
  </main>;
}
