import { admin, getUser, verifyRequestOrigin } from "@netlify/identity";
import { createClient } from "@supabase/supabase-js";
import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";

const headers = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers });

function appleClientSecret() {
  const { APPLE_SIGN_IN_TEAM_ID: team, APPLE_SIGN_IN_KEY_ID: keyId, APPLE_SIGN_IN_PRIVATE_KEY: key } = process.env;
  if (!team || !keyId || !key) throw new Error("Apple account deletion is not configured yet. Please keep your account and try again after the service is configured.");
  const now = Math.floor(Date.now() / 1000);
  const enc = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const payload = `${enc({ alg: "ES256", kid: keyId })}.${enc({ iss: team, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: "au.driveready.app" })}`;
  return `${payload}.${sign("sha256", Buffer.from(payload), { key: createPrivateKey(key.replace(/\\n/g, "\n")), dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

async function appleToken(authorizationCode: string, expectedUserId: string) {
  const clientSecret = appleClientSecret();
  const response = await fetch("https://appleid.apple.com/auth/token", {
    method: "POST", body: new URLSearchParams({ client_id: "au.driveready.app", client_secret: clientSecret, code: authorizationCode, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Apple could not verify your identity. Please try deleting again and complete Apple sign-in.");
  const tokens = await response.json() as { id_token?: string; refresh_token?: string; access_token?: string };
  const parts = tokens.id_token?.split(".");
  if (!parts || parts.length !== 3) throw new Error("Apple identity verification failed.");
  const header = JSON.parse(Buffer.from(parts[0], "base64url").toString());
  const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString());
  const keysResponse = await fetch("https://appleid.apple.com/auth/keys", { signal: AbortSignal.timeout(15000) });
  if (!keysResponse.ok) throw new Error("Apple identity verification is temporarily unavailable.");
  const keys = await keysResponse.json() as { keys: Array<{ kid: string; kty: string; n: string; e: string }> };
  const jwk = keys.keys.find((key) => key.kid === header.kid);
  if (header.alg !== "RS256" || !jwk || !verify("RSA-SHA256", Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(parts[2], "base64url")) ||
      claims.iss !== "https://appleid.apple.com" || claims.aud !== "au.driveready.app" || claims.sub !== expectedUserId || claims.exp <= Date.now() / 1000) {
    throw new Error("Apple account verification failed. Please use the original Apple Account.");
  }
  const token = tokens.refresh_token || tokens.access_token;
  if (!token) throw new Error("Apple did not provide an authorization token for deletion.");
  return { clientSecret, token, hint: tokens.refresh_token ? "refresh_token" : "access_token" };
}

export default async (request: Request) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try { verifyRequestOrigin(request); } catch { return json({ error: "Invalid request origin" }, 403); }
  try {
    const body = await request.json() as { authorizationCode?: string; appleUserId?: string; supabaseAccessToken?: string };
    let identityUser: Awaited<ReturnType<typeof getUser>> = null;
    let apple: Awaited<ReturnType<typeof appleToken>> | null = null;
    if (body.authorizationCode && body.appleUserId) {
      apple = await appleToken(body.authorizationCode, body.appleUserId);
    } else {
      identityUser = await getUser();
      if (!identityUser) return json({ error: "Please sign out and sign in again before deleting your account. Apple accounts require the updated iOS app." }, 401);
    }

    // Cloud records use ON DELETE CASCADE. Verify the supplied session rather than trusting a client user ID.
    if (body.supabaseAccessToken) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!url || !serviceKey) throw new Error("Cloud account deletion is not configured. Your account has been kept so you can retry.");
      const cloud = createClient(url, serviceKey, { auth: { persistSession: false } });
      const { data, error } = await cloud.auth.getUser(body.supabaseAccessToken);
      if (error || !data.user) return json({ error: "Cloud session expired. Please sign in again." }, 401);
      const result = await cloud.auth.admin.deleteUser(data.user.id);
      if (result.error) throw new Error("Unable to remove cloud account data. Please retry deletion.");
    }

    if (apple) {
      const response = await fetch("https://appleid.apple.com/auth/revoke", {
        method: "POST", body: new URLSearchParams({ client_id: "au.driveready.app", client_secret: apple.clientSecret, token: apple.token, token_type_hint: apple.hint }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error("Apple authorization could not be revoked. Please retry account deletion.");
    } else if (identityUser) {
      await admin.deleteUser(identityUser.id);
    }
    return json({ ok: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Account deletion failed. Please try again." }, 503);
  }
};
