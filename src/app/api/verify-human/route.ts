import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SIGNING_SECRET =
  process.env.HUMAN_VERIFY_SECRET ||
  process.env.NETLIFY_SITE_ID ||
  "driveready-au-human-check-v1";

interface ChallengePayload {
  nonce: string;
  targetPct: number; // 58..86
  issuedAt: number;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", SIGNING_SECRET)
    .update(payloadB64)
    .digest("hex");
}

function encodeChallenge(payload: ChallengePayload): string {
  const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(b64);
  return `${b64}.${sig}`;
}

function decodeChallenge(token: string): ChallengePayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = signPayload(b64);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    return JSON.parse(
      Buffer.from(b64, "base64url").toString("utf8")
    ) as ChallengePayload;
  } catch {
    return null;
  }
}

export async function GET() {
  const targetPct = 58 + crypto.randomInt(0, 28); // 58%..85%
  const payload: ChallengePayload = {
    nonce: crypto.randomBytes(12).toString("hex"),
    targetPct,
    issuedAt: Date.now(),
  };
  const challengeToken = encodeChallenge(payload);
  return NextResponse.json(
    {
      challengeToken,
      targetPct,
      tolerancePct: 7,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      challengeToken?: string;
      positionPct?: number;
      dragDurationMs?: number;
      honeypot?: string;
    };

    // Reject automated bots that fill hidden honeypot inputs
    if (body.honeypot && body.honeypot.trim().length > 0) {
      return NextResponse.json(
        { verified: false, error: "Verification failed." },
        { status: 400 }
      );
    }

    if (!body.challengeToken || typeof body.positionPct !== "number") {
      return NextResponse.json(
        { verified: false, error: "Missing verification data." },
        { status: 400 }
      );
    }

    const decoded = decodeChallenge(body.challengeToken);
    if (!decoded) {
      return NextResponse.json(
        { verified: false, error: "Invalid verification challenge. Please refresh." },
        { status: 400 }
      );
    }

    const ageMs = Date.now() - decoded.issuedAt;
    if (ageMs < 220 || ageMs > 5 * 60 * 1000) {
      return NextResponse.json(
        {
          verified: false,
          error:
            ageMs < 220
              ? "Too fast — please slide naturally."
              : "Challenge expired. Please try again.",
        },
        { status: 400 }
      );
    }

    const dragMs = Number(body.dragDurationMs) || 0;
    if (dragMs < 140) {
      return NextResponse.json(
        { verified: false, error: "Please slide the marker smoothly into the target." },
        { status: 400 }
      );
    }

    const diff = Math.abs(body.positionPct - decoded.targetPct);
    if (diff > 7) {
      return NextResponse.json(
        {
          verified: false,
          error: "Not quite lined up — slide into the green zone and release.",
        },
        { status: 400 }
      );
    }

    const passPayload = Buffer.from(
      JSON.stringify({
        ok: true,
        nonce: decoded.nonce,
        verifiedAt: Date.now(),
      }),
      "utf8"
    ).toString("base64url");
    const verifiedToken = `${passPayload}.${signPayload(passPayload)}`;

    return NextResponse.json({
      verified: true,
      verifiedToken,
    });
  } catch {
    return NextResponse.json(
      { verified: false, error: "Verification check error." },
      { status: 500 }
    );
  }
}
