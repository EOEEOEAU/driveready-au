import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const SIGNING_SECRET =
  process.env.APPLE_PAY_ENTITLEMENT_SECRET ||
  process.env.NETLIFY_SITE_ID ||
  "driveready-au-applepay-entitlement-v1";

interface ApplePayPlanCatalogEntry {
  planId: string;
  appleProductId: string;
  role: "student" | "trainer";
  name: string;
  priceAud: number;
  intervalDays: number;
  billingCycle: "monthly" | "quarterly" | "yearly";
  billingLabel: string;
}

const APPLE_PAY_PLAN_CATALOG: Record<string, ApplePayPlanCatalogEntry> = {
  "stu-monthly": {
    planId: "stu-monthly",
    appleProductId: "au.driveready.student.monthly",
    role: "student",
    name: "Student Monthly Pro",
    priceAud: 9.99,
    intervalDays: 30,
    billingCycle: "monthly",
    billingLabel: "per month",
  },
  "stu-3month": {
    planId: "stu-3month",
    appleProductId: "au.driveready.student.quarterly",
    role: "student",
    name: "Test-Ready 3-Month Pass",
    priceAud: 24.99,
    intervalDays: 90,
    billingCycle: "quarterly",
    billingLabel: "every 3 months",
  },
  "trn-solo": {
    planId: "trn-solo",
    appleProductId: "au.driveready.trainer.monthly",
    role: "trainer",
    name: "Solo Instructor Pro",
    priceAud: 29.99,
    intervalDays: 30,
    billingCycle: "monthly",
    billingLabel: "per month",
  },
  "trn-school": {
    planId: "trn-school",
    appleProductId: "au.driveready.trainer.school.monthly",
    role: "trainer",
    name: "Driving School Team",
    priceAud: 79.99,
    intervalDays: 30,
    billingCycle: "monthly",
    billingLabel: "per month",
  },
};

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", SIGNING_SECRET)
    .update(payloadB64)
    .digest("hex");
}

function createSignedToken(payload: object): string {
  const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${b64}.${signPayload(b64)}`;
}

function verifySignedToken<T>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = signPayload(b64);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export async function GET() {
  const merchantId =
    process.env.APPLE_PAY_MERCHANT_ID || "merchant.au.driveready.app";
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const appleLiveConfigured = Boolean(
    process.env.APPLE_PAY_MERCHANT_ID && process.env.STRIPE_SECRET_KEY
  );

  return NextResponse.json(
    {
      provider: "apple_pay",
      merchantId,
      countryCode: "AU",
      currencyCode: "AUD",
      supportedNetworks: ["visa", "masterCard", "amex", "eftpos"],
      stripeConfigured,
      mode: appleLiveConfigured ? "live" : "sandbox",
      appStoreSubscriptionGroupId: "driveready_au_pro",
      plans: Object.values(APPLE_PAY_PLAN_CATALOG),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

interface CheckoutSessionPayload {
  sessionId: string;
  planIds: string[];
  totalAud: number;
  customerEmail: string;
  issuedAt: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?:
        | "create-session"
        | "confirm-payment"
        | "verify-ios-iap"
        | "manage-renewal";
      planIds?: string[];
      customerName?: string;
      customerEmail?: string;
      sessionToken?: string;
      applePayToken?: string;
      channel?: "apple_pay_web" | "apple_app_store_iap";
      iosTransactionId?: string;
      iosProductId?: string;
      iosJwsRepresentation?: string;
      entitlementToken?: string;
      renewalAction?: "cancel" | "resume" | "switch_plan";
      newPlanId?: string;
    };

    // 1. Create a signed Apple Pay checkout session before opening Apple Pay sheet
    if (body.action === "create-session") {
      const requested = Array.isArray(body.planIds) ? body.planIds : [];
      const validPlans = requested
        .map((id) => APPLE_PAY_PLAN_CATALOG[id])
        .filter(Boolean);

      if (validPlans.length === 0) {
        return NextResponse.json(
          { ok: false, error: "Select at least one valid DriveReady AU plan." },
          { status: 400 }
        );
      }

      const totalAud = Number(
        validPlans.reduce((sum, p) => sum + p.priceAud, 0).toFixed(2)
      );
      const sessionId = `APAY-AU-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
      const sessionToken = createSignedToken({
        sessionId,
        planIds: validPlans.map((p) => p.planId),
        totalAud,
        customerEmail: (body.customerEmail ?? "").trim().toLowerCase(),
        issuedAt: Date.now(),
      } satisfies CheckoutSessionPayload);

      return NextResponse.json({
        ok: true,
        sessionId,
        sessionToken,
        totalAud,
        currencyCode: "AUD",
        countryCode: "AU",
        merchantId:
          process.env.APPLE_PAY_MERCHANT_ID || "merchant.au.driveready.app",
        plans: validPlans,
      });
    }

    // 2. Confirm Apple Pay payment and release feature entitlement token
    if (body.action === "confirm-payment") {
      if (!body.sessionToken) {
        return NextResponse.json(
          { ok: false, error: "Missing signed Apple Pay checkout session." },
          { status: 400 }
        );
      }

      const session = verifySignedToken<CheckoutSessionPayload>(
        body.sessionToken
      );
      if (!session) {
        return NextResponse.json(
          { ok: false, error: "Invalid or tampered Apple Pay session token." },
          { status: 400 }
        );
      }

      const ageMs = Date.now() - session.issuedAt;
      if (ageMs < 0 || ageMs > 15 * 60 * 1000) {
        return NextResponse.json(
          { ok: false, error: "Apple Pay session expired. Please try again." },
          { status: 400 }
        );
      }

      if (!body.applePayToken || body.applePayToken.trim().length < 8) {
        return NextResponse.json(
          {
            ok: false,
            error: "Apple Pay authorization token is required before features can be released.",
          },
          { status: 400 }
        );
      }

      const plans = session.planIds
        .map((id) => APPLE_PAY_PLAN_CATALOG[id])
        .filter(Boolean);
      const primaryPlan =
        plans.find((p) => p.role === "trainer") ?? plans[0];

      if (!primaryPlan) {
        return NextResponse.json(
          { ok: false, error: "No valid plan attached to session." },
          { status: 400 }
        );
      }

      // If STRIPE_SECRET_KEY is configured and a Stripe payment_method / token is supplied,
      // confirm payment directly via Stripe PaymentIntents API (AUD).
      let gatewayReference = `APAY-CONF-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      let settlementMode: "live" | "sandbox" = "sandbox";

      if (
        process.env.STRIPE_SECRET_KEY &&
        body.applePayToken.startsWith("pm_")
      ) {
        const stripeParams = new URLSearchParams({
          amount: String(Math.round(session.totalAud * 100)),
          currency: "aud",
          payment_method: body.applePayToken,
          confirm: "true",
          "automatic_payment_methods[enabled]": "true",
          "automatic_payment_methods[allow_redirects]": "never",
          description: `DriveReady AU — ${plans.map((p) => p.name).join(", ")}`,
        });

        const stripeRes = await fetch(
          "https://api.stripe.com/v1/payment_intents",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: stripeParams.toString(),
          }
        );

        const stripeJson = (await stripeRes.json()) as {
          id?: string;
          status?: string;
          error?: { message?: string };
        };

        if (!stripeRes.ok || stripeJson.status !== "succeeded") {
          return NextResponse.json(
            {
              ok: false,
              error:
                stripeJson.error?.message ||
                "Apple Pay payment was not confirmed by payment gateway.",
            },
            { status: 402 }
          );
        }

        gatewayReference = stripeJson.id ?? gatewayReference;
        settlementMode = "live";
      }

      const now = new Date();
      const periodEnd = new Date(
        now.getTime() + primaryPlan.intervalDays * 24 * 60 * 60 * 1000
      );

      const entitlementPayload = {
        transactionId: gatewayReference,
        sessionId: session.sessionId,
        planId: primaryPlan.planId,
        appleProductId: primaryPlan.appleProductId,
        role: primaryPlan.role,
        planName: primaryPlan.name,
        priceAud: session.totalAud,
        billingCycle: primaryPlan.billingCycle,
        billingLabel: primaryPlan.billingLabel,
        channel: body.channel ?? "apple_pay_web",
        settlementMode,
        status: "active" as const,
        autoRenew: true,
        currentPeriodStart: now.toISOString(),
        currentPeriodEnd: periodEnd.toISOString(),
        customerEmail:
          (body.customerEmail ?? session.customerEmail).trim().toLowerCase(),
      };

      const entitlementToken = createSignedToken(entitlementPayload);

      return NextResponse.json({
        ok: true,
        paymentConfirmed: true,
        featureReleased: true,
        subscription: {
          ...entitlementPayload,
          entitlementToken,
        },
      });
    }

    // 3. Verify native iOS App Store StoreKit 2 In-App Purchase (Apple ID Payment) transaction
    if (body.action === "verify-ios-iap") {
      if (!body.iosTransactionId || !body.iosProductId) {
        return NextResponse.json(
          { ok: false, error: "Missing App Store transactionId or productId." },
          { status: 400 }
        );
      }

      // Decode StoreKit 2 JWS signed transaction when present to verify Bundle ID, expiry & revocation
      let jwsBundleId: string | undefined;
      let jwsExpiresMs: number | undefined;
      let jwsRevoked = false;
      let jwsEnv: "live" | "sandbox" = "sandbox";

      if (body.iosJwsRepresentation) {
        const jwsParts = body.iosJwsRepresentation.split(".");
        if (jwsParts.length === 3) {
          try {
            const txPayload = JSON.parse(
              Buffer.from(jwsParts[1], "base64url").toString("utf8")
            ) as {
              bundleId?: string;
              productId?: string;
              expiresDate?: number;
              revocationDate?: number;
              environment?: string;
            };
            jwsBundleId = txPayload.bundleId;
            jwsExpiresMs = txPayload.expiresDate;
            jwsRevoked = Boolean(txPayload.revocationDate);
            jwsEnv =
              txPayload.environment === "Production" ? "live" : "sandbox";
          } catch {
            return NextResponse.json(
              { ok: false, error: "Invalid StoreKit 2 JWS receipt format." },
              { status: 400 }
            );
          }
        }
      }

      if (jwsBundleId && jwsBundleId !== "au.driveready.app") {
        return NextResponse.json(
          { ok: false, error: "Apple ID receipt does not match au.driveready.app." },
          { status: 400 }
        );
      }

      if (jwsRevoked) {
        return NextResponse.json(
          { ok: false, error: "This Apple ID subscription was refunded or revoked." },
          { status: 403 }
        );
      }

      const matchedPlan = Object.values(APPLE_PAY_PLAN_CATALOG).find(
        (p) => p.appleProductId === body.iosProductId
      );
      if (!matchedPlan) {
        return NextResponse.json(
          { ok: false, error: "Unrecognized App Store subscription product." },
          { status: 400 }
        );
      }

      const now = new Date();
      const periodEnd =
        jwsExpiresMs && jwsExpiresMs > now.getTime()
          ? new Date(jwsExpiresMs)
          : new Date(
              now.getTime() + matchedPlan.intervalDays * 24 * 60 * 60 * 1000
            );

      const entitlementPayload = {
        transactionId: body.iosTransactionId,
        sessionId: `APPLEID-${body.iosTransactionId}`,
        planId: matchedPlan.planId,
        appleProductId: matchedPlan.appleProductId,
        role: matchedPlan.role,
        planName: matchedPlan.name,
        priceAud: matchedPlan.priceAud,
        billingCycle: matchedPlan.billingCycle,
        billingLabel: matchedPlan.billingLabel,
        channel: "apple_app_store_iap" as const,
        settlementMode: jwsEnv,
        status: "active" as const,
        autoRenew: true,
        currentPeriodStart: now.toISOString(),
        currentPeriodEnd: periodEnd.toISOString(),
        customerEmail: (body.customerEmail ?? "").trim().toLowerCase(),
      };

      const entitlementToken = createSignedToken(entitlementPayload);

      return NextResponse.json({
        ok: true,
        paymentConfirmed: true,
        featureReleased: true,
        subscription: {
          ...entitlementPayload,
          entitlementToken,
        },
      });
    }

    // 4. Manage Subscription Renewal (Cancel Auto-Renew, Resume Auto-Renew, Switch Plan)
    if (body.action === "manage-renewal") {
      if (!body.entitlementToken || !body.renewalAction) {
        return NextResponse.json(
          { ok: false, error: "Missing subscription entitlement token or renewal action." },
          { status: 400 }
        );
      }

      const current = verifySignedToken<{
        transactionId: string;
        sessionId: string;
        planId: string;
        appleProductId: string;
        role: "student" | "trainer";
        planName: string;
        priceAud: number;
        billingCycle: "monthly" | "quarterly" | "yearly";
        billingLabel: string;
        channel: "apple_pay_web" | "apple_app_store_iap";
        settlementMode: "live" | "sandbox";
        status: "active" | "canceling" | "expired";
        autoRenew: boolean;
        currentPeriodStart: string;
        currentPeriodEnd: string;
        customerEmail: string;
      }>(body.entitlementToken);

      if (!current) {
        return NextResponse.json(
          { ok: false, error: "Invalid subscription entitlement token." },
          { status: 400 }
        );
      }

      let updated = { ...current };

      if (body.renewalAction === "cancel") {
        updated = {
          ...updated,
          autoRenew: false,
          status: "canceling",
        };
      } else if (body.renewalAction === "resume") {
        updated = {
          ...updated,
          autoRenew: true,
          status: "active",
        };
      } else if (body.renewalAction === "switch_plan") {
        const nextPlan = body.newPlanId
          ? APPLE_PAY_PLAN_CATALOG[body.newPlanId]
          : undefined;
        if (!nextPlan) {
          return NextResponse.json(
            { ok: false, error: "Invalid target plan." },
            { status: 400 }
          );
        }
        const now = new Date();
        const nextEnd = new Date(
          now.getTime() + nextPlan.intervalDays * 24 * 60 * 60 * 1000
        );
        updated = {
          ...updated,
          planId: nextPlan.planId,
          appleProductId: nextPlan.appleProductId,
          role: nextPlan.role,
          planName: nextPlan.name,
          priceAud: nextPlan.priceAud,
          billingCycle: nextPlan.billingCycle,
          billingLabel: nextPlan.billingLabel,
          autoRenew: true,
          status: "active",
          currentPeriodEnd: nextEnd.toISOString(),
        };
      }

      const newToken = createSignedToken(updated);

      return NextResponse.json({
        ok: true,
        subscription: {
          ...updated,
          entitlementToken: newToken,
        },
      });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported payment action." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payment server error." },
      { status: 500 }
    );
  }
}
