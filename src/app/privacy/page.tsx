import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy & Terms | DriveReady AU",
  description:
    "Privacy Policy, Terms of Use, Auto-Renewable Subscription Disclosures, and Account Deletion policy for DriveReady AU.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4 pb-12">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-road-card px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-highway/20 px-3 py-1 text-[11px] font-black text-green-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Effective 7 December 2026
        </span>
      </div>

      <article className="space-y-6 rounded-2xl border border-slate-800 bg-road-card p-6 sm:p-8">
        <div>
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            DriveReady AU — Privacy Policy &amp; Terms of Use
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Applies to the DriveReady AU iOS App Store application (Bundle ID:{" "}
            <code className="text-slate-200">au.driveready.app</code>) and web
            application.
          </p>
        </div>

        <section className="space-y-2 text-xs leading-relaxed text-slate-300">
          <h2 className="text-base font-black text-white">
            1. Data We Collect &amp; How It Is Used
          </h2>
          <p>
            <strong>Account Sign-In:</strong> When you sign in with Apple or
            Google, we receive only your display name and email address to
            identify whether your account opens the Student learning path or the
            Driving Trainer portal.
          </p>
          <p>
            <strong>On-Device Camera (Hand Gestures &amp; Head Cam):</strong>{" "}
            Optional camera features inside the 2D Driving Simulator process
            frames <strong>100% locally on your device</strong>. Camera video is
            never recorded, stored, or transmitted to any server or third party.
          </p>
          <p>
            <strong>Learning Progress:</strong> Your selected Australian state,
            quiz progress, simulator runs, and trainer logbook entries are
            stored locally on your device (and synced only if you explicitly
            connect a trainer or cloud workspace).
          </p>
        </section>

        <section className="space-y-2 text-xs leading-relaxed text-slate-300">
          <h2 className="text-base font-black text-white">
            2. Auto-Renewable Subscriptions &amp; Billing Terms
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Plans Available:</strong> Student Monthly Pro (A$9.99/month),
              Test-Ready 3-Month Pass (A$24.99 every 3 months), Solo Instructor
              Pro (A$29.00/month), and Driving School Team (A$79.00/month).
            </li>
            <li>
              <strong>Payment:</strong> On iOS, payment is charged to your Apple
              Account (via Apple Pay / StoreKit 2) upon confirmation of purchase.
              On Web, payment is confirmed via Apple Pay before full features are
              released.
            </li>
            <li>
              <strong>Automatic Renewal:</strong> Subscriptions automatically
              renew unless auto-renew is turned off at least 24 hours before the
              end of the current billing period.
            </li>
            <li>
              <strong>Managing or Cancelling Renewal:</strong> You can manage,
              switch plans, or cancel auto-renewal anytime inside DriveReady AU
              (Plans → Manage Renewal) or in iOS{" "}
              <strong>Settings → Apple Account → Subscriptions</strong>.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs leading-relaxed text-slate-300">
          <h2 className="text-base font-black text-white">
            3. Account &amp; Data Deletion
          </h2>
          <p>
            Open <Link href="/account" className="underline">Account → Delete my account</Link>{" "}
            to permanently delete your profile and learning data. Apple accounts
            require reauthentication so their authorization can be revoked. If
            deletion cannot complete, the app reports an error and keeps local
            data so you can retry. Deleting an account does not cancel an Apple
            subscription; manage subscriptions separately in Apple Account Settings.
            Sample workspaces can be removed with Delete sample data.
          </p>
        </section>

        <section className="space-y-2 text-xs leading-relaxed text-slate-300">
          <h2 className="text-base font-black text-white">
            4. Educational Disclaimer
          </h2>
          <p>
            DriveReady AU is an independent Australian driver-education training
            tool and is not affiliated with Transport for NSW, VicRoads, TMR
            Queensland, WA Department of Transport, or any state licensing
            authority. Always follow official state road handbooks and
            accredited driving instructors on public roads.
          </p>
        </section>
      </article>
    </div>
  );
}
