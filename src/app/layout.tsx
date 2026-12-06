import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppNav } from "@/components/ui/AppNav";
import { AuthGate } from "@/components/ui/AuthGate";

export const metadata: Metadata = {
  title: "DriveReady AU | Australian Driving Test Prep & 2D PDA Simulator",
  description:
    "Gamified Australian learner driver training for State Theory Tests (WA, NSW, VIC, QLD, SA, TAS, ACT, NT), 2D Left-Hand-Drive PDA Simulator, and Real-World Supervisor Assessor Mode.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DriveReady AU",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F172A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-AU">
      <body className="font-sans antialiased bg-road-bg text-slate-100 road-grid-bg selection:bg-lplate selection:text-slate-950">
        <AppNav />
        <main className="mx-auto min-h-[calc(100dvh-4rem)] max-w-6xl px-4 pb-24 pt-4 sm:px-6 lg:pb-10 lg:pt-6">
          <AuthGate>{children}</AuthGate>
        </main>
      </body>
    </html>
  );
}
