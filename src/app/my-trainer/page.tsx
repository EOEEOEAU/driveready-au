"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bot,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock,
  Link2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlink,
  UserCheck,
} from "lucide-react";
import { getStateConfig } from "@/data/states";
import {
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LocalDriveReadyState,
} from "@/lib/storage";
import { calculateReadiness } from "@/lib/readinessEngine";
import { Button } from "@/components/ui/Button";

const AI_TOPICS = [
  "Zero-Knowledge Australian Road Rules Basics",
  "Intersections, Give Way & Roundabouts Review",
  "Speed Limits, School Zones & Demerits",
  "Pre-Exam Weak-Spot Coaching",
];

const IN_PERSON_TOPICS = [
  "First Beginner Car Control & Quiet Streets",
  "Intersections, STOP Signs & Roundabouts",
  "Lane Changes, Merging & Blind-Spot Checks",
  "Parking Manoeuvres & Pre-PDA Mock Route",
];

function parseInviteInput(raw: string): {
  inviteCode: string;
  trainerName?: string;
  instructorLicenceNo?: string;
} {
  const trimmed = raw.trim();
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      return {
        inviteCode: (url.searchParams.get("invite") || "TRN-LINK").toUpperCase(),
        trainerName: url.searchParams.get("trainer") || undefined,
        instructorLicenceNo: url.searchParams.get("lic") || undefined,
      };
    }
  } catch {
    // Fall back to raw invite code
  }
  return {
    inviteCode: trimmed.toUpperCase() || "TRN-WA-48291",
  };
}

function MyTrainerContent() {
  const searchParams = useSearchParams();
  const urlInvite = searchParams.get("invite");
  const urlTrainer = searchParams.get("trainer");
  const urlLic = searchParams.get("lic");

  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Session booking state (unlocked once trainer link is accepted)
  const [lessonMode, setLessonMode] = useState<"ai-guided" | "in-person">(
    "in-person"
  );
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [startTime, setStartTime] = useState("16:00");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [pickupLocation, setPickupLocation] = useState("");
  const [lessonFocus, setLessonFocus] = useState(IN_PERSON_TOPICS[0]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setAppState(driveReadyRepo.getState());
    if (urlInvite) {
      setLinkInput(urlInvite);
    }
    setMounted(true);
  }, [urlInvite]);

  const stateCfg = useMemo(
    () => getStateConfig(appState.selectedState),
    [appState.selectedState]
  );
  const readiness = useMemo(() => calculateReadiness(appState), [appState]);

  const activeStudent = useMemo(
    () =>
      appState.students.find((s) => s.id === appState.activeStudentId) ??
      appState.students[0] ??
      null,
    [appState.students, appState.activeStudentId]
  );

  const myBookings = useMemo(
    () =>
      activeStudent
        ? appState.lessonBookings.filter(
            (b) => b.studentId === activeStudent.id
          )
        : [],
    [appState.lessonBookings, activeStudent]
  );

  const pendingTasks = useMemo(
    () =>
      activeStudent
        ? appState.allocatedTasks.filter(
            (t) => t.studentId === activeStudent.id && t.status !== "completed"
          )
        : [],
    [appState.allocatedTasks, activeStudent]
  );

  const isLinked = appState.trainerLink?.status === "accepted";

  const incomingInvite = useMemo(() => {
    if (urlInvite) {
      return {
        trainerName: urlTrainer || "Alex Morgan",
        instructorLicenceNo: urlLic || "WA-DI-48291",
        inviteCode: urlInvite.toUpperCase(),
      };
    }
    if (appState.trainerLink && appState.trainerLink.status === "pending") {
      return {
        trainerName: appState.trainerLink.trainerName,
        instructorLicenceNo: appState.trainerLink.instructorLicenceNo,
        inviteCode: appState.trainerLink.inviteCode,
      };
    }
    return null;
  }, [urlInvite, urlTrainer, urlLic, appState.trainerLink]);

  const showNotice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleAcceptInvite = (custom?: {
    trainerName?: string;
    instructorLicenceNo?: string;
    inviteCode?: string;
  }) => {
    const next = driveReadyRepo.acceptTrainerLink(custom);
    setAppState(next);
    showNotice(
      `Connected with ${next.trainerLink?.trainerName}! Your trainer can now manage your progress and sessions.`
    );
  };

  const handlePasteLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkInput.trim()) return;
    const parsed = parseInviteInput(linkInput);
    handleAcceptInvite(parsed);
    setLinkInput("");
  };

  const handleSelectMode = (mode: "ai-guided" | "in-person") => {
    setLessonMode(mode);
    setLessonFocus(mode === "ai-guided" ? AI_TOPICS[0] : IN_PERSON_TOPICS[0]);
  };

  const handleBookSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const updated = driveReadyRepo.requestLessonBooking({
      studentId: activeStudent.id,
      lessonMode,
      date,
      startTime,
      durationMinutes: lessonMode === "ai-guided" ? 30 : durationMinutes,
      pickupLocation,
      lessonFocus,
      notes,
    });
    setAppState(updated);
    setNotes("");
    showNotice(
      `Session booked with ${appState.trainerLink?.trainerName} — synced to Trainer Portal!`
    );
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
        Loading My Trainer...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-road-card px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-highway/20 text-green-400">
            <Link2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white">My Driving Trainer</h1>
            <p className="text-xs text-slate-400">
              {isLinked
                ? "Connected — your trainer manages your progress, tasks & session bookings"
                : "Accept your trainer's invite link to share your progress & book sessions"}
            </p>
          </div>
        </div>
        <Link href="/quiz/practice">
          <Button variant="secondary" size="sm">
            Theory Pool →
          </Button>
        </Link>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-highway/50 bg-highway/15 px-4 py-2.5 text-xs font-bold text-green-300">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          {toast}
        </div>
      )}

      {/* STAGE 1: NOT YET LINKED — ACCEPT TRAINER LINK */}
      {!isLinked ? (
        <div className="space-y-4">
          {incomingInvite && (
            <div className="rounded-2xl border-2 border-lplate/50 bg-road-card p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lplate/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-lplate">
                <Sparkles className="h-3.5 w-3.5" />
                Trainer Invite Link Received
              </span>
              <h2 className="mt-2.5 text-xl font-black text-white">
                {incomingInvite.trainerName} invited you to connect
              </h2>
              <p className="mt-1 font-mono text-xs text-slate-400">
                Instructor Licence: {incomingInvite.instructorLicenceNo} · Code:{" "}
                {incomingInvite.inviteCode}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300 sm:grid-cols-3">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-400" />
                  <span>Track your theory progress &amp; weak rules</span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-400" />
                  <span>Assign study tasks &amp; sign logbook hours</span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-400" />
                  <span>Book AI Guided or In-Person sessions</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => handleAcceptInvite(incomingInvite)}
                >
                  <UserCheck className="h-4 w-4" />
                  Accept Trainer Link
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setAppState(driveReadyRepo.disconnectTrainerLink());
                    showNotice("Invite dismissed.");
                  }}
                >
                  Decline
                </Button>
              </div>
            </div>
          )}

          {/* Paste Any Trainer Link / Invite Code */}
          <form
            onSubmit={handlePasteLinkSubmit}
            className="space-y-3 rounded-2xl border border-slate-800 bg-road-card p-5"
          >
            <h3 className="text-sm font-black text-white">
              Have a Trainer Invite Link or Code?
            </h3>
            <p className="text-xs text-slate-400">
              Paste the link or code from your driving instructor (e.g.{" "}
              <code className="text-lplate">TRN-WA-48291</code>) to accept and
              unlock session booking.
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                required
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="Paste trainer invite link or code (e.g. TRN-WA-48291)"
                className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-lplate focus:outline-none"
              />
              <Button type="submit" variant="success">
                Accept &amp; Connect
              </Button>
            </div>
          </form>
        </div>
      ) : (
        /* STAGE 2: CONNECTED TO TRAINER — SHARED PROGRESS & BOOK SESSION */
        <>
          {/* Linked Trainer Card + Shared Progress */}
          <div className="rounded-2xl border border-highway/50 bg-road-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-highway/20 text-green-400">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-black text-white">
                      {appState.trainerLink?.trainerName}
                    </h2>
                    <span className="rounded-full bg-highway/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-green-300">
                      Linked Trainer
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-400">
                    Licence: {appState.trainerLink?.instructorLicenceNo} · Code:{" "}
                    {appState.trainerLink?.inviteCode}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAppState(driveReadyRepo.disconnectTrainerLink());
                  showNotice("Disconnected trainer link.");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
              >
                <Unlink className="h-3.5 w-3.5" />
                Unlink
              </button>
            </div>

            {/* Progress Shared with Trainer */}
            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Pass Readiness
                </p>
                <p className="mt-0.5 font-mono text-lg font-black text-lplate">
                  {readiness.overallPct}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Logbook Hours
                </p>
                <p className="mt-0.5 font-mono text-lg font-black text-green-400">
                  {((activeStudent?.loggedMinutes ?? 0) / 60).toFixed(1)}h
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Trainer Tasks
                </p>
                <p className="mt-0.5 font-mono text-lg font-black text-blue-300">
                  {pendingTasks.length} open
                </p>
              </div>
            </div>
          </div>

          {/* Book a Session with Linked Trainer */}
          <form
            onSubmit={handleBookSession}
            className="space-y-4 rounded-2xl border border-slate-800 bg-road-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-lplate" />
                <h3 className="text-sm font-black text-white">
                  Book a Session with {appState.trainerLink?.trainerName}
                </h3>
              </div>

              <div className="flex gap-1.5 rounded-xl bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => handleSelectMode("in-person")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition-all ${
                    lessonMode === "in-person"
                      ? "bg-highway text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <CarFront className="h-3.5 w-3.5" />
                  In-Person
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode("ai-guided")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition-all ${
                    lessonMode === "ai-guided"
                      ? "bg-lplate text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Bot className="h-3.5 w-3.5" />
                  AI Guided
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  Time
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              {lessonMode === "in-person" ? (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Duration
                  </label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value={60}>60 mins ($80)</option>
                    <option value={90}>90 mins ($115)</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Format
                  </label>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-bold text-lplate">
                    Online · 30m AI Guided (Free)
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  Session Focus ({stateCfg.code})
                </label>
                <select
                  value={lessonFocus}
                  onChange={(e) => setLessonFocus(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                >
                  {(lessonMode === "ai-guided" ? AI_TOPICS : IN_PERSON_TOPICS).map(
                    (topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    )
                  )}
                </select>
              </div>
              {lessonMode === "in-person" ? (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Pickup Suburb / Address
                  </label>
                  <input
                    type="text"
                    required
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    placeholder="e.g. Joondalup Station / Home address"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Notes for Trainer (optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Help me review Give Way rules"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant={lessonMode === "ai-guided" ? "primary" : "success"}
              >
                Book {lessonMode === "ai-guided" ? "AI Guided" : "In-Person"}{" "}
                Session
              </Button>
            </div>
          </form>

          {/* My Booked Sessions */}
          <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
            <h3 className="text-sm font-black text-white">
              Scheduled &amp; Requested Sessions ({myBookings.length})
            </h3>
            {myBookings.length === 0 ? (
              <p className="mt-2.5 text-xs text-slate-400">
                No sessions booked yet. Use the form above to schedule with{" "}
                {appState.trainerLink?.trainerName}.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {myBookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                            bk.lessonMode === "ai-guided"
                              ? "bg-lplate/20 text-lplate"
                              : "bg-blue-500/20 text-blue-300"
                          }`}
                        >
                          {bk.lessonMode === "ai-guided"
                            ? "🤖 AI Guided"
                            : "🚗 In-Person"}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                            bk.status === "Requested"
                              ? "bg-amber-500/20 text-amber-300"
                              : bk.status === "Completed"
                              ? "bg-highway text-white"
                              : "bg-regulatory text-white"
                          }`}
                        >
                          {bk.status === "Requested"
                            ? "Pending Confirmation"
                            : bk.status}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          {bk.date} · {bk.startTime} ({bk.durationMinutes}m)
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-white">
                        {bk.lessonFocus}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="h-3 w-3" />
                        {bk.pickupLocation}
                      </p>
                    </div>

                    {bk.status === "Requested" && (
                      <button
                        type="button"
                        onClick={() =>
                          setAppState(driveReadyRepo.deleteBooking(bk.id))
                        }
                        title="Cancel request"
                        className="rounded-lg p-1.5 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function MyTrainerPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
          Loading My Trainer...
        </div>
      }
    >
      <MyTrainerContent />
    </Suspense>
  );
}
