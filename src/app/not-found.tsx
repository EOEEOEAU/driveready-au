import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md space-y-5 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-slate-950 bg-lplate text-3xl font-black text-slate-950 shadow-glowYellow">
        L
      </div>
      <h1 className="text-2xl font-black text-white">Page Not Found</h1>
      <p className="text-xs text-slate-400">
        This road doesn&apos;t exist in DriveReady AU. Head back to the main
        dashboard to continue your driving prep.
      </p>
      <Link
        href="/"
        className="inline-flex items-center justify-center rounded-xl bg-lplate px-5 py-2.5 text-xs font-black text-slate-950 shadow-glowYellow hover:opacity-90"
      >
        Back to DriveReady AU
      </Link>
    </div>
  );
}
