import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface AppleV2Payload {
  notificationType?: string;
  subtype?: string;
  notificationUUID?: string;
  data?: {
    appAppleId?: number;
    bundleId?: string;
    environment?: "Sandbox" | "Production";
    signedTransactionInfo?: string;
    signedRenewalInfo?: string;
  };
}

function decodeJwsPayload<T>(jws?: string): T | null {
  if (!jws) return null;
  const parts = jws.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8")
    ) as T;
  } catch {
    return null;
  }
}

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: "DriveReady AU — Apple App Store Server Notifications V2",
      bundleId: "au.driveready.app",
      appAppleId: 6844089604,
      supportedNotifications: [
        "SUBSCRIBED",
        "DID_RENEW",
        "DID_CHANGE_RENEWAL_STATUS",
        "DID_CHANGE_RENEWAL_PREF",
        "EXPIRED",
        "GRACE_PERIOD_EXPIRED",
        "REFUND",
        "REVOKE",
      ],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * Receives signed Apple App Store Server Notifications V2 webhooks
 * (configured in App Store Connect -> App Information -> App Store Server Notifications).
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { signedPayload?: string };
    if (!body.signedPayload) {
      return NextResponse.json(
        { ok: false, error: "Missing signedPayload." },
        { status: 400 }
      );
    }

    const decoded = decodeJwsPayload<AppleV2Payload>(body.signedPayload);
    if (!decoded) {
      return NextResponse.json(
        { ok: false, error: "Malformed JWS signedPayload." },
        { status: 400 }
      );
    }

    const bundleId = decoded.data?.bundleId;
    if (bundleId && bundleId !== "au.driveready.app") {
      return NextResponse.json(
        { ok: false, error: "Bundle ID mismatch." },
        { status: 400 }
      );
    }

    const tx = decodeJwsPayload<{
      transactionId?: string;
      originalTransactionId?: string;
      productId?: string;
      expiresDate?: number;
      revocationDate?: number;
    }>(decoded.data?.signedTransactionInfo);

    const renewal = decodeJwsPayload<{
      autoRenewStatus?: number;
      autoRenewProductId?: string;
    }>(decoded.data?.signedRenewalInfo);

    return NextResponse.json({
      ok: true,
      received: true,
      notificationUUID: decoded.notificationUUID ?? null,
      notificationType: decoded.notificationType ?? "UNKNOWN",
      subtype: decoded.subtype ?? null,
      environment: decoded.data?.environment ?? "Production",
      productId: tx?.productId ?? null,
      transactionId: tx?.transactionId ?? null,
      autoRenewEnabled: renewal ? renewal.autoRenewStatus === 1 : null,
      expiresAt: tx?.expiresDate
        ? new Date(tx.expiresDate).toISOString()
        : null,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to process Apple notification." },
      { status: 500 }
    );
  }
}
