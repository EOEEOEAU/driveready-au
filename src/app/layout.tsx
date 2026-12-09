import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppNav } from "@/components/ui/AppNav";
import { AuthGate } from "@/components/ui/AuthGate";

export const metadata: Metadata = {
  title: "DriveReady AU | Australian Driving Test Prep & 2D PDA Simulator",
  description:
    "Gamified Australian learner driver training for State Theory Tests (WA, NSW, VIC, QLD, SA, TAS, ACT, NT), 2D Cockpit Driving Simulator, AI Study Plan, and Driving Trainer Portal.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/app-store/AppIcon-1024x1024.png", sizes: "1024x1024", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "DriveReady AU — Australian Driving Test Prep & 2D Cockpit Simulator",
    description:
      "AI Study Plan, 214 AU Road Rule Questions, 2D Windscreen Driving Simulator & Driving Trainer Portal across all 8 Australian states.",
    images: [
      {
        url: "/app-store/AppStore-Promo-1200x630.png",
        width: 1200,
        height: 630,
        alt: "DriveReady AU App Store Banner",
      },
    ],
  },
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
  viewportFit: "cover",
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
        <main className="mx-auto min-h-[calc(100dvh-4rem)] max-w-6xl overflow-x-hidden px-3 pb-28 pt-3 sm:px-6 sm:pb-24 sm:pt-4 lg:pb-10 lg:pt-6">
          <AuthGate>{children}</AuthGate>
        </main>
      </body>
    </html>
  );
}
