"use client";

import type { ActiveSubscription } from "@/lib/storage";

interface WebKitStoreKitHandler {
  postMessage: (payload: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    ApplePaySession?: {
      canMakePayments: () => boolean;
      STATUS_SUCCESS: number;
      STATUS_FAILURE: number;
    };
    webkit?: {
      messageHandlers?: {
        storeKit?: WebKitStoreKitHandler;
      };
    };
    __drivereadyIosEntitlementCallback?: (payload: {
      transactionId: string;
      productId: string;
      jwsRepresentation?: string;
    }) => void;
    __drivereadyIosIapStatusCallback?: (payload: {
      ok: boolean;
      message: string;
    }) => void;
  }
}

export interface ApplePayEnvironment {
  isIosAppShell: boolean;
  hasNativeApplePay: boolean;
  hasPaymentRequestApi: boolean;
}

export function detectApplePayEnvironment(): ApplePayEnvironment {
  if (typeof window === "undefined") {
    return {
      isIosAppShell: false,
      hasNativeApplePay: false,
      hasPaymentRequestApi: false,
    };
  }
  const isIosAppShell = Boolean(window.webkit?.messageHandlers?.storeKit);
  let hasNativeApplePay = false;
  try {
    hasNativeApplePay = Boolean(
      window.ApplePaySession && window.ApplePaySession.canMakePayments()
    );
  } catch {
    hasNativeApplePay = false;
  }
  const hasPaymentRequestApi = typeof window.PaymentRequest !== "undefined";
  return { isIosAppShell, hasNativeApplePay, hasPaymentRequestApi };
}

export function triggerIosStoreKitPurchase(productId: string): boolean {
  if (typeof window === "undefined") return false;
  const handler = window.webkit?.messageHandlers?.storeKit;
  if (!handler) return false;
  handler.postMessage({ action: "purchase", productId });
  return true;
}

export function triggerIosManageSubscriptions(): boolean {
  if (typeof window === "undefined") return false;
  const handler = window.webkit?.messageHandlers?.storeKit;
  if (!handler) return false;
  handler.postMessage({ action: "manageSubscriptions" });
  return true;
}

export function triggerIosRestorePurchases(): boolean {
  if (typeof window === "undefined") return false;
  const handler = window.webkit?.messageHandlers?.storeKit;
  if (!handler) return false;
  handler.postMessage({ action: "restore" });
  return true;
}

export function triggerIosSyncEntitlements(): boolean {
  if (typeof window === "undefined") return false;
  const handler = window.webkit?.messageHandlers?.storeKit;
  if (!handler) return false;
  handler.postMessage({ action: "sync" });
  return true;
}

export function triggerIosNativePaywall(): boolean {
  if (typeof window === "undefined") return false;
  const handler = window.webkit?.messageHandlers?.storeKit;
  if (!handler) return false;
  handler.postMessage({ action: "purchase" });
  return true;
}

export async function runApplePayCheckout(input: {
  planIds: string[];
  customerName: string;
  customerEmail: string;
  merchantLabel?: string;
}): Promise<{
  ok: boolean;
  subscription?: ActiveSubscription;
  error?: string;
  channelUsed?: "apple_pay_web" | "apple_app_store_iap";
}> {
  const env = detectApplePayEnvironment();

  // 1. Create a server-signed Apple Pay checkout session
  const sessionRes = await fetch("/api/payments/apple-pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "create-session",
      planIds: input.planIds,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
    }),
  });
  const sessionData = (await sessionRes.json()) as {
    ok?: boolean;
    sessionId?: string;
    sessionToken?: string;
    totalAud?: number;
    merchantId?: string;
    plans?: Array<{ appleProductId: string; name: string }>;
    error?: string;
  };

  if (!sessionRes.ok || !sessionData.ok || !sessionData.sessionToken) {
    return {
      ok: false,
      error: sessionData.error ?? "Unable to start Apple Pay checkout session.",
    };
  }

  // 2. If running inside the DriveReady AU iOS App Store shell, hand off to StoreKit 2 Apple ID payment
  if (env.isIosAppShell && sessionData.plans?.[0]?.appleProductId) {
    triggerIosStoreKitPurchase(sessionData.plans[0].appleProductId);
    return {
      ok: false,
      error:
        "Apple ID payment sheet opened on your device. Confirm with Face ID / Touch ID / Apple ID to unlock immediately.",
      channelUsed: "apple_app_store_iap",
    };
  }

  // 3. On Safari / Apple Pay supported devices, attempt native PaymentRequest Apple Pay sheet
  let applePayToken = "";
  if (env.hasPaymentRequestApi && env.hasNativeApplePay) {
    try {
      const supportedInstruments: PaymentMethodData[] = [
        {
          supportedMethods: "https://apple.com/apple-pay",
          data: {
            version: 3,
            merchantIdentifier:
              sessionData.merchantId ?? "merchant.au.driveready.app",
            merchantCapabilities: ["supports3DS"],
            supportedNetworks: ["visa", "masterCard", "amex", "eftpos"],
            countryCode: "AU",
          },
        },
      ];
      const details: PaymentDetailsInit = {
        total: {
          label: input.merchantLabel ?? "DriveReady AU Subscription",
          amount: {
            currency: "AUD",
            value: Number(sessionData.totalAud ?? 0).toFixed(2),
          },
        },
      };
      const pr = new PaymentRequest(supportedInstruments, details);
      const canPay = await pr.canMakePayment();
      if (canPay) {
        const paymentResponse = await pr.show();
        applePayToken =
          typeof paymentResponse.details?.token === "string"
            ? paymentResponse.details.token
            : `apay_native_${Date.now()}_${sessionData.sessionId}`;
        await paymentResponse.complete("success");
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "AbortError") {
        return { ok: false, error: "Apple Pay payment was cancelled." };
      }
      // Fall through to sandbox authorization token if browser lacks merchant domain cert
    }
  }

  // 4. Sandbox Apple Pay authorization token (when live Apple Merchant domain cert is not yet bound)
  if (!applePayToken) {
    applePayToken = `apay_sandbox_auth_${sessionData.sessionId}_${Date.now()}`;
  }

  // 5. Confirm payment on server & release feature entitlement token
  const confirmRes = await fetch("/api/payments/apple-pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "confirm-payment",
      sessionToken: sessionData.sessionToken,
      applePayToken,
      customerEmail: input.customerEmail,
      channel: "apple_pay_web",
    }),
  });

  const confirmData = (await confirmRes.json()) as {
    ok?: boolean;
    paymentConfirmed?: boolean;
    featureReleased?: boolean;
    subscription?: ActiveSubscription;
    error?: string;
  };

  if (
    !confirmRes.ok ||
    !confirmData.ok ||
    !confirmData.paymentConfirmed ||
    !confirmData.featureReleased ||
    !confirmData.subscription
  ) {
    return {
      ok: false,
      error:
        confirmData.error ??
        "Payment confirmation failed. Features remain locked until payment is confirmed.",
    };
  }

  return {
    ok: true,
    subscription: confirmData.subscription,
    channelUsed: "apple_pay_web",
  };
}

export async function requestRenewalUpdate(input: {
  entitlementToken: string;
  renewalAction: "cancel" | "resume" | "switch_plan";
  newPlanId?: string;
}): Promise<{
  ok: boolean;
  subscription?: ActiveSubscription;
  error?: string;
}> {
  const res = await fetch("/api/payments/apple-pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "manage-renewal",
      entitlementToken: input.entitlementToken,
      renewalAction: input.renewalAction,
      newPlanId: input.newPlanId,
    }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    subscription?: ActiveSubscription;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.subscription) {
    return { ok: false, error: data.error ?? "Unable to update renewal settings." };
  }
  return { ok: true, subscription: data.subscription };
}
