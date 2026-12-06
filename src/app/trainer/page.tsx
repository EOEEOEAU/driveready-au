"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpenCheck,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  ExternalLink,
  Link2,
  ListChecks,
  Lock,
  MapPin,
  Moon,
  Plus,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import {
  ALL_CATEGORIES,
  AU_STATE_LIST,
  getStateConfig,
  QuestionCategory,
  SpecificAUState,
} from "@/data/states";
import {
  AllocatedTaskType,
  BEHAVIOUR_TAG_PRESETS,
  DEFAULT_LOCAL_STATE,
  driveReadyRepo,
  LessonBooking,
  LocalDriveReadyState,
  PDA_MANOEUVRES,
  TrainerStudent,
  TrainingRecord,
} from "@/lib/storage";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const TASK_PRESETS: Array<{
  type: AllocatedTaskType;
  label: string;
  title: string;
  desc: string;
  xp: number;
  coins: number;
}> = [
  {
    type: "road-mock-sim",
    label: "2D Full Road Mock",
    title: "Pass 4-Checkpoint Road Mock",
    desc: "Complete Stop line, 40 School Zone, Head Check merge & Zebra Crossing.",
    xp: 150,
    coins: 80,
  },
  {
    type: "hpt-sim",
    label: "2D Hazard Perception Test",
    title: "Score 12/15+ on Hazard Test",
    desc: "Spot reversing SUVs, darting pedestrians & dusk cut-ins early.",
    xp: 140,
    coins: 70,
  },
  {
    type: "theory-mock",
    label: "State Theory Mock Exam",
    title: "Pass Official State Mock Exam",
    desc: "Reach official state pass mark under timed test conditions.",
    xp: 150,
    coins: 75,
  },
  {
    type: "theory-category",
    label: "Theory Category Drill",
    title: "Drill Weak Theory Category (90%+)",
    desc: "Focus on this specific road-rule topic before our next lesson.",
    xp: 100,
    coins: 50,
  },
  {
    type: "time-attack",
    label: "60s Time Attack Blitz",
    title: "Score 10+ in 60s Time Attack",
    desc: "Build fast hazard & road-rule reflexes under clock pressure.",
    xp: 120,
    coins: 60,
  },
  {
    type: "real-road-drill",
    label: "Supervised Road Practice",
    title: "30-Min Parent Supervised Drive",
    desc: "Practise Mirror -> Signal -> Head Check before every lane move.",
    xp: 130,
    coins: 65,
  },
];

function computeEndTime(startTime: string, durationMinutes: number): string {
  const [hStr, mStr] = startTime.split(":");
  const total = (Number(hStr) || 0) * 60 + (Number(mStr) || 0) + durationMinutes;
  const eh = Math.floor(total / 60) % 24;
  const em = total % 60;
  return `${String(eh).padStart(2, "0")}:${String(em).padStart(2, "0")}`;
}

export default function TrainerPortalPage() {
  const [appState, setAppState] =
    useState<LocalDriveReadyState>(DEFAULT_LOCAL_STATE);
  const [mounted, setMounted] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("stu-liam");
  const [activeTab, setActiveTab] = useState<"bookings" | "records" | "tasks">(
    "bookings"
  );
  const [toast, setToast] = useState<string | null>(null);

  // Clean Modals (forms stay hidden until clicked!)
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  // Add Student form
  const [newName, setNewName] = useState("");
  const [newState, setNewState] = useState<SpecificAUState>("WA");
  const [newTrans, setNewTrans] = useState<"Automatic" | "Manual">("Automatic");
  const [newHours, setNewHours] = useState("10");

  // Booking form
  const [bkDate, setBkDate] = useState("2026-12-12");
  const [bkTime, setBkTime] = useState("15:30");
  const [bkDuration, setBkDuration] = useState(60);
  const [bkLocation, setBkLocation] = useState("Local Licensing Centre");
  const [bkFocus, setBkFocus] = useState("Pre-PDA Mock Route");
  const [bkFee, setBkFee] = useState(80);

  // Combined Training + Behaviour Log form
  const [recDate, setRecDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [recTime, setRecTime] = useState("15:00");
  const [recDuration, setRecDuration] = useState(60);
  const [recIsNight, setRecIsNight] = useState(false);
  const [recDistKm, setRecDistKm] = useState(32);
  const [recCompetency, setRecCompetency] =
    useState<TrainingRecord["competencyStatus"]>("Developing");
  const [recManoeuvres, setRecManoeuvres] = useState<string[]>([
    "Stop & Give Way",
    "Multi-Lane Roundabouts",
  ]);
  const [recTags, setRecTags] = useState<string[]>([]);
  const [recRating, setRecRating] = useState(4);
  const [recLicence, setRecLicence] = useState("WA-DI-48291");
  const [recNotes, setRecNotes] = useState("");

  // Allocate Task form
  const [taskType, setTaskType] = useState<AllocatedTaskType>("road-mock-sim");
  const [taskTitle, setTaskTitle] = useState(TASK_PRESETS[0].title);
  const [taskDesc, setTaskDesc] = useState(TASK_PRESETS[0].desc);
  const [taskCategory, setTaskCategory] = useState<QuestionCategory>(
    "Intersections & Give Way"
  );
  const [taskDue, setTaskDue] = useState("2026-12-14");
  const [taskPriority, setTaskPriority] = useState<"High" | "Normal">("High");

  useEffect(() => {
    const loaded = driveReadyRepo.getState();
    setAppState(loaded);
    if (loaded.activeStudentId) setSelectedStudentId(loaded.activeStudentId);
    setMounted(true);
  }, []);

  // Trainer 5-Minute Free Trial Countdown -> Subscription Required
  const trainerNeedsSub =
    mounted &&
    appState.authUser?.role === "trainer" &&
    !appState.trainerSubscriptionActive;
  const trainerTrialExpired =
    trainerNeedsSub && appState.trainerTrialRemainingSec <= 0;

  useEffect(() => {
    if (!trainerNeedsSub || trainerTrialExpired) return;
    const timer = window.setInterval(() => {
      setAppState(driveReadyRepo.consumeTrainerTrialSeconds(1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [trainerNeedsSub, trainerTrialExpired]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  };

  const student = useMemo(
    () =>
      appState.students.find((s) => s.id === selectedStudentId) ??
      appState.students[0] ??
      null,
    [appState.students, selectedStudentId]
  );

  const stateCfg = getStateConfig(student?.stateCode ?? "WA");

  const studentBookings = useMemo(
    () =>
      student
        ? appState.lessonBookings.filter((b) => b.studentId === student.id)
        : [],
    [appState.lessonBookings, student]
  );

  const studentRecords = useMemo(
    () =>
      student
        ? appState.trainingRecords.filter((r) => r.studentId === student.id)
        : [],
    [appState.trainingRecords, student]
  );

  const studentBehaviours = useMemo(
    () =>
      student
        ? appState.behaviourRecords.filter((b) => b.studentId === student.id)
        : [],
    [appState.behaviourRecords, student]
  );

  const studentTasks = useMemo(
    () =>
      student
        ? appState.allocatedTasks.filter((t) => t.studentId === student.id)
        : [],
    [appState.allocatedTasks, student]
  );

  const totalHours = student
    ? Number((student.loggedMinutes / 60).toFixed(1))
    : 0;
  const nightHours = Number(
    (
      studentRecords
        .filter((r) => r.isNightDrive)
        .reduce((s, r) => s + r.durationMinutes, 0) / 60
    ).toFixed(1)
  );
  const logbookPct = Math.min(
    100,
    Math.round((totalHours / stateCfg.logbookHoursGoal) * 100)
  );

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const next = driveReadyRepo.addStudent({
      name: newName.trim(),
      stateCode: newState,
      transmission: newTrans,
      licenceStage: "Learner (L)",
      targetTestDate: "2027-02-20",
      loggedMinutes: Math.round((Number(newHours) || 0) * 60),
      notes: "Active learner enrolled via Trainer Portal.",
    });
    setAppState(next);
    setSelectedStudentId(next.activeStudentId);
    setNewName("");
    setStudentModalOpen(false);
    showToast(`Added ${newName.trim()}!`);
  };

  const handleAddBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    const next = driveReadyRepo.addBooking({
      studentId: student.id,
      date: bkDate,
      startTime: bkTime,
      durationMinutes: bkDuration,
      pickupLocation: bkLocation.trim() || "Home Pickup",
      lessonFocus: bkFocus.trim() || "Driving Lesson",
      feeAud: Math.max(0, Number(bkFee) || 0),
      paymentStatus: "Unpaid",
      notes: "",
    });
    setAppState(next);
    setBookingModalOpen(false);
    showToast(`Lesson booked for ${student.name} on ${bkDate}!`);
  };

  const handleCompleteBooking = (bk: LessonBooking) => {
    const next = driveReadyRepo.updateBookingStatus(bk.id, "Completed");
    setAppState(next);
    setRecDate(bk.date);
    setRecTime(bk.startTime);
    setRecDuration(bk.durationMinutes);
    setRecIsNight(Number(bk.startTime.split(":")[0]) >= 18);
    setRecNotes(`Completed lesson: ${bk.lessonFocus}`);
    setRecordModalOpen(true);
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    const endTime = computeEndTime(recTime, recDuration);
    const baseOdo = 42000;
    let next = driveReadyRepo.addTrainingRecord({
      studentId: student.id,
      lessonDate: recDate,
      startTime: recTime,
      endTime,
      durationMinutes: recDuration,
      isNightDrive: recIsNight,
      odometerStartKm: baseOdo,
      odometerEndKm: baseOdo + Math.max(0, Number(recDistKm) || 0),
      weatherCondition: recIsNight ? "Dusk / Night" : "Dry",
      trafficDensity: "Moderate",
      manoeuvresPractised: recManoeuvres,
      competencyStatus: recCompetency,
      instructorSigned: true,
      instructorLicenceNo: recLicence.trim() || "WA-DI-48291",
      summaryNotes: recNotes.trim() || "Signed-off supervised driving lesson.",
    });

    if (recTags.length > 0 || recNotes.trim()) {
      next = driveReadyRepo.addBehaviourRecord({
        studentId: student.id,
        lessonDate: recDate,
        durationMinutes: 0, // minutes already added by training record
        roadEnvironment: recIsNight ? "Night / Wet Weather" : "Suburban",
        ratings: {
          observation: recRating,
          speedControl: recRating,
          gapSelection: recRating,
          vehicleControl: recRating,
          calmness: recRating,
        },
        tags: recTags,
        criticalIncidents: 0,
        trainerNotes: recNotes.trim() || "Lesson behaviour logged.",
      });
    }

    setAppState(next);
    setRecTags([]);
    setRecNotes("");
    setRecordModalOpen(false);
    setActiveTab("records");
    showToast(`Signed off +${recDuration} min lesson for ${student.name}!`);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !taskTitle.trim()) return;
    const preset = TASK_PRESETS.find((p) => p.type === taskType);
    const next = driveReadyRepo.allocateTask({
      studentId: student.id,
      title: taskTitle.trim(),
      description: taskDesc.trim(),
      taskType,
      targetCategory:
        taskType === "theory-category" ? taskCategory : undefined,
      dueDate: taskDue,
      priority: taskPriority,
      xpReward: preset?.xp ?? 120,
      coinReward: preset?.coins ?? 60,
    });
    setAppState(next);
    setTaskModalOpen(false);
    showToast(`Task assigned to ${student.name}!`);
  };

  const handleExportCsv = () => {
    if (!student || studentRecords.length === 0) return;
    const header =
      "Student,State,Date,Start,End,Minutes,Night,DistanceKm,Competency,Manoeuvres,Licence,Notes";
    const rows = studentRecords.map((r) =>
      [
        student.name,
        student.stateCode,
        r.lessonDate,
        r.startTime,
        r.endTime,
        r.durationMinutes,
        r.isNightDrive ? "Yes" : "No",
        Math.max(0, r.odometerEndKm - r.odometerStartKm),
        r.competencyStatus,
        r.manoeuvresPractised.join(" | "),
        r.instructorLicenceNo,
        `"${r.summaryNotes.replace(/"/g, '""')}"`,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TrainingLog_${student.name.replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-800 bg-road-card p-8 text-center text-sm text-slate-400">
        Loading Trainer Portal...
      </div>
    );
  }

  if (appState.authUser?.role !== "trainer") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-road-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-highway/20 text-green-400">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-black text-white">
          Trainer Login Required
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          {appState.authUser?.role === "student"
            ? `You are currently signed in as Student (${appState.authUser.name}). Sign in with a Driving Instructor account to manage students, bookings, and logbooks.`
            : "This area is separated for accredited driving trainers to manage student rosters, bookings, training logs, and tasks."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Link href="/login?role=trainer">
            <Button variant="success">Sign In as Trainer →</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary">Back to Student Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (trainerTrialExpired) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border-2 border-highway bg-road-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-highway/20 text-green-400">
          <Crown className="h-7 w-7" />
        </div>
        <span className="mt-3 inline-block rounded-full bg-highway/20 px-3 py-1 font-mono text-[10px] font-black uppercase text-green-300">
          5-Minute Trainer Trial Ended
        </span>
        <h1 className="mt-2 text-2xl font-black text-white">
          Unlock Your Driving Trainer Subscription
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Your 5-minute free Trainer trial has finished. Subscribe to{" "}
          <strong className="text-green-300">Solo Instructor Pro ($29/mo)</strong>{" "}
          or <strong className="text-lplate">Driving School Team ($79/mo)</strong>{" "}
          to keep managing students, bookings, official logbooks, and allocating
          unlimited 2D Sim access.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Button
            variant="success"
            onClick={() =>
              setAppState(
                driveReadyRepo.activateTrainerSubscription(
                  "Solo Instructor Pro ($29/mo)"
                )
              )
            }
          >
            Unlock Solo Instructor Pro ($29/mo)
          </Button>
          <Link href="/pricing?tab=trainer">
            <Button variant="secondary">Compare Trainer Plans →</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Live Trainer 5-Min Trial Strip */}
      {trainerNeedsSub && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-highway/50 bg-highway/15 px-4 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-green-300">
            <Clock className="h-3.5 w-3.5" />
            Trainer Free Trial:{" "}
            <strong className="font-mono">
              {Math.floor(appState.trainerTrialRemainingSec / 60)}:
              {String(appState.trainerTrialRemainingSec % 60).padStart(2, "0")}
            </strong>{" "}
            left · Subscribe to keep managing students &amp; allocating 2D Sim.
          </span>
          <Link href="/pricing?tab=trainer">
            <Button variant="success" size="sm">
              <Crown className="h-3.5 w-3.5" />
              Upgrade Trainer Plan
            </Button>
          </Link>
        </div>
      )}

      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white">Trainer Portal</h1>
            <span className="rounded-full bg-highway/20 px-2.5 py-0.5 font-mono text-[10px] font-black text-green-300">
              {appState.authUser.name} · {appState.authUser.instructorLicenceNo}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Simple student management · bookings, logbook records &amp; tasks
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              const trainerName = appState.authUser?.name ?? "Alex Morgan";
              const lic = appState.authUser?.instructorLicenceNo ?? "WA-DI-48291";
              const code = `TRN-${lic.replace(/[^A-Z0-9]/gi, "").slice(-6).toUpperCase()}`;
              const origin =
                typeof window !== "undefined" ? window.location.origin : "";
              const inviteUrl = `${origin}/my-trainer?invite=${encodeURIComponent(
                code
              )}&trainer=${encodeURIComponent(
                trainerName
              )}&lic=${encodeURIComponent(lic)}`;
              if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(inviteUrl).catch(() => {});
              }
              showToast(`Copied Trainer Invite Link (${code}) — send to student!`);
            }}
          >
            <Link2 className="h-4 w-4" />
            Copy Invite Link
          </Button>
          <Button
            variant="info"
            size="sm"
            onClick={() => setStudentModalOpen(true)}
          >
            <UserPlus className="h-4 w-4" />
            Add Student
          </Button>
          <Link href="/">
            <Button variant="secondary" size="sm">
              <ExternalLink className="h-4 w-4" />
              Student View
            </Button>
          </Link>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-lplate/50 bg-lplate/15 px-4 py-2 text-xs font-bold text-lplate">
          ✓ {toast}
        </div>
      )}

      {/* Compact Student Switcher Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {appState.students.map((stu: TrainerStudent) => {
          const active = student?.id === stu.id;
          return (
            <button
              key={stu.id}
              onClick={() => setSelectedStudentId(stu.id)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all ${
                active
                  ? "border-lplate bg-lplate text-slate-950 shadow-glowYellow"
                  : "border-slate-700 bg-road-card text-slate-300 hover:border-slate-500"
              }`}
            >
              <span>{stu.name}</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  active
                    ? "bg-slate-950/20 text-slate-950"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {stu.stateCode}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Student Summary Card */}
      {student && (
        <div className="rounded-2xl border border-slate-800 bg-road-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white">{student.name}</h2>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-300">
                  {student.stateCode} · {student.transmission}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Logbook:{" "}
                <strong className="font-mono text-white">
                  {totalHours} / {stateCfg.logbookHoursGoal} hrs
                </strong>{" "}
                ({logbookPct}%) · Night:{" "}
                <strong className="font-mono text-blue-300">
                  {nightHours} hrs
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={student.simAllocatedByTrainer ? "success" : "secondary"}
                size="sm"
                onClick={() => {
                  const next = driveReadyRepo.toggleStudentSimAllocation(
                    student.id
                  );
                  setAppState(next);
                  const nowAllocated = next.students.find(
                    (s) => s.id === student.id
                  )?.simAllocatedByTrainer;
                  showToast(
                    nowAllocated
                      ? `Allocated Unlimited 2D Sim to ${student.name}!`
                      : `Revoked Trainer 2D Sim allocation for ${student.name}.`
                  );
                }}
              >
                <CarFront className="h-4 w-4" />
                {student.simAllocatedByTrainer
                  ? "✓ 2D Sim Allocated"
                  : "Allocate 2D Sim"}
              </Button>

              {appState.activeStudentId !== student.id ? (
                <Button
                  variant="info"
                  size="sm"
                  onClick={() => {
                    setAppState(driveReadyRepo.setActiveStudent(student.id));
                    showToast(`Synced Student Dashboard to ${student.name}`);
                  }}
                >
                  <UserCheck className="h-4 w-4" />
                  Sync to Student App
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-xl bg-highway/20 px-3 py-1.5 text-xs font-bold text-green-400">
                  <CheckCircle2 className="h-4 w-4" /> Active in Student App
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full rounded-full bg-lplate transition-all"
              style={{ width: `${logbookPct}%` }}
            />
          </div>

          {/* Just 3 Clean Tabs */}
          <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-900 p-1.5">
            <button
              onClick={() => setActiveTab("bookings")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-extrabold transition-all ${
                activeTab === "bookings"
                  ? "bg-lplate text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <CalendarClock className="h-4 w-4" />
              <span>Bookings ({studentBookings.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("records")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-extrabold transition-all ${
                activeTab === "records"
                  ? "bg-highway text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <BookOpenCheck className="h-4 w-4" />
              <span>Training Log ({studentRecords.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("tasks")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-extrabold transition-all ${
                activeTab === "tasks"
                  ? "bg-regulatory text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <ListChecks className="h-4 w-4" />
              <span>Tasks ({studentTasks.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: BOOKINGS (CLEAN LIST + MODAL BUTTON) */}
      {student && activeTab === "bookings" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-white">
              Lesson Bookings — {student.name}
            </h3>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setBookingModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Book Lesson
            </Button>
          </div>

          {studentBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-road-card/60 p-8 text-center text-xs text-slate-400">
              No lessons booked yet. Click <strong>+ Book Lesson</strong> above.
            </div>
          ) : (
            <div className="space-y-2.5">
              {studentBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-road-card p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-black text-lplate">
                        {bk.date} · {bk.startTime} ({bk.durationMinutes}m)
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          bk.lessonMode === "ai-guided"
                            ? "bg-lplate/20 text-lplate"
                            : "bg-slate-800 text-slate-300"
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
                          ? "Student Request"
                          : bk.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-white">
                      {bk.lessonFocus}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400">
                      <MapPin className="h-3.5 w-3.5" />
                      {bk.pickupLocation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() =>
                        setAppState(driveReadyRepo.toggleBookingPayment(bk.id))
                      }
                      className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold ${
                        bk.paymentStatus === "Paid"
                          ? "border-highway/50 bg-highway/20 text-green-300"
                          : "border-pplate/50 bg-pplate/15 text-rose-300"
                      }`}
                    >
                      ${bk.feeAud} · {bk.paymentStatus}
                    </button>
                    {bk.status === "Requested" && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setAppState(
                            driveReadyRepo.updateBookingStatus(
                              bk.id,
                              "Scheduled"
                            )
                          );
                          showToast("Approved student lesson request!");
                        }}
                      >
                        Approve Request
                      </Button>
                    )}
                    {bk.status === "Scheduled" && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleCompleteBooking(bk)}
                      >
                        Complete &amp; Log
                      </Button>
                    )}
                    <button
                      onClick={() =>
                        setAppState(driveReadyRepo.deleteBooking(bk.id))
                      }
                      className="rounded-lg p-1.5 text-slate-500 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TRAINING LOG & BEHAVIOUR (CLEAN LIST + MODAL BUTTON) */}
      {student && activeTab === "records" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-white">
              Official Training Log &amp; Behaviour — {student.name}
            </h3>
            <div className="flex items-center gap-2">
              {studentRecords.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleExportCsv}
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              )}
              <Button
                variant="success"
                size="sm"
                onClick={() => setRecordModalOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Log Lesson
              </Button>
            </div>
          </div>

          {studentRecords.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-road-card/60 p-8 text-center text-xs text-slate-400">
              No training sessions logged yet. Click <strong>+ Log Lesson</strong>{" "}
              to sign off hours and behaviour.
            </div>
          ) : (
            <div className="space-y-2.5">
              {studentRecords.map((rec) => {
                const matchBeh = studentBehaviours.find(
                  (b) => b.lessonDate === rec.lessonDate
                );
                return (
                  <div
                    key={rec.id}
                    className="rounded-2xl border border-slate-800 bg-road-card p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-black text-lplate">
                          {rec.lessonDate} · {rec.durationMinutes}m
                        </span>
                        {rec.isNightDrive && (
                          <span className="inline-flex items-center gap-1 rounded bg-regulatory/25 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                            <Moon className="h-3 w-3" /> Night
                          </span>
                        )}
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                          {Math.max(0, rec.odometerEndKm - rec.odometerStartKm)}{" "}
                          km
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                          rec.competencyStatus === "PDA Competent"
                            ? "bg-highway text-white"
                            : "bg-lplate text-slate-950"
                        }`}
                      >
                        {rec.competencyStatus}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-200">
                      {rec.summaryNotes}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {rec.manoeuvresPractised.map((m) => (
                        <span
                          key={m}
                          className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300"
                        >
                          {m}
                        </span>
                      ))}
                      {matchBeh?.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-pplate/20 px-2 py-0.5 text-[10px] font-bold text-rose-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-2 text-[11px]">
                      <span className="font-bold text-green-400">
                        ✓ Signed ({rec.instructorLicenceNo})
                      </span>
                      <button
                        onClick={() =>
                          setAppState(
                            driveReadyRepo.deleteTrainingRecord(rec.id)
                          )
                        }
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ALLOCATED TASKS (CLEAN LIST + MODAL BUTTON) */}
      {student && activeTab === "tasks" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-white">
              Homework Tasks — {student.name}
            </h3>
            <Button
              variant="info"
              size="sm"
              onClick={() => setTaskModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Assign Task
            </Button>
          </div>

          {studentTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-road-card/60 p-8 text-center text-xs text-slate-400">
              No homework assigned yet. Click <strong>+ Assign Task</strong> to
              send practice straight to {student.name}&apos;s Dashboard.
            </div>
          ) : (
            <div className="space-y-2.5">
              {studentTasks.map((t) => {
                const done = t.status === "completed";
                return (
                  <div
                    key={t.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-road-card p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                            done
                              ? "bg-highway text-white"
                              : t.priority === "High"
                              ? "bg-pplate text-white"
                              : "bg-regulatory text-white"
                          }`}
                        >
                          {done ? "DONE" : t.priority}
                        </span>
                        <span className="text-sm font-bold text-white">
                          {t.title}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {t.description}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-slate-500">
                        Due {t.dueDate} · +{t.xpReward} XP · +{t.coinReward} 🪙
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant={done ? "secondary" : "success"}
                        size="sm"
                        onClick={() =>
                          setAppState(
                            driveReadyRepo.updateTaskStatus(
                              t.id,
                              done ? "assigned" : "completed"
                            )
                          )
                        }
                      >
                        {done ? "Reopen" : "Mark Done"}
                      </Button>
                      <button
                        onClick={() =>
                          setAppState(driveReadyRepo.deleteAllocatedTask(t.id))
                        }
                        className="rounded-lg p-1.5 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD STUDENT */}
      <Modal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        title="Add New Student"
        borderAccent="blue"
      >
        <form onSubmit={handleAddStudent} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Student Full Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={newState}
              onChange={(e) => setNewState(e.target.value as SpecificAUState)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            >
              {AU_STATE_LIST.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code}
                </option>
              ))}
            </select>
            <select
              value={newTrans}
              onChange={(e) =>
                setNewTrans(e.target.value as "Automatic" | "Manual")
              }
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            >
              <option value="Automatic">Auto</option>
              <option value="Manual">Manual</option>
            </select>
            <input
              type="number"
              min={0}
              value={newHours}
              onChange={(e) => setNewHours(e.target.value)}
              placeholder="Hours"
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 font-mono text-xs text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStudentModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="info">
              Add Student
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: BOOK LESSON */}
      <Modal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        title={`Book Lesson — ${student?.name ?? ""}`}
        borderAccent="yellow"
      >
        <form onSubmit={handleAddBooking} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              required
              value={bkDate}
              onChange={(e) => setBkDate(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="time"
              required
              value={bkTime}
              onChange={(e) => setBkTime(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            />
            <select
              value={bkDuration}
              onChange={(e) => setBkDuration(Number(e.target.value))}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            >
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
              <option value={120}>120 min</option>
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Pickup Location"
            value={bkLocation}
            onChange={(e) => setBkLocation(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Lesson Focus"
              value={bkFocus}
              onChange={(e) => setBkFocus(e.target.value)}
              className="col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min={0}
              value={bkFee}
              onChange={(e) => setBkFee(Number(e.target.value))}
              placeholder="$ AUD"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setBookingModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Confirm Booking
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: LOG OFFICIAL TRAINING RECORD & BEHAVIOUR */}
      <Modal
        open={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title={`Log Training Record — ${student?.name ?? ""}`}
        borderAccent="green"
      >
        <form onSubmit={handleSaveRecord} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              required
              value={recDate}
              onChange={(e) => setRecDate(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            />
            <select
              value={recDuration}
              onChange={(e) => setRecDuration(Number(e.target.value))}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            >
              <option value={45}>45 min</option>
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
              <option value={120}>120 min</option>
            </select>
            <button
              type="button"
              onClick={() => setRecIsNight((n) => !n)}
              className={`rounded-xl border px-2 py-2 text-xs font-bold ${
                recIsNight
                  ? "border-regulatory bg-regulatory/25 text-blue-300"
                  : "border-slate-700 bg-slate-900 text-slate-300"
              }`}
            >
              {recIsNight ? "🌙 Night" : "☀️ Day"}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min={0}
              value={recDistKm}
              onChange={(e) => setRecDistKm(Number(e.target.value))}
              placeholder="Dist (km)"
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 font-mono text-xs text-white"
            />
            <select
              value={recCompetency}
              onChange={(e) =>
                setRecCompetency(
                  e.target.value as TrainingRecord["competencyStatus"]
                )
              }
              className="rounded-xl border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
            >
              <option value="Introduced">Introduced</option>
              <option value="Developing">Developing</option>
              <option value="PDA Competent">PDA Competent</option>
            </select>
            <input
              type="text"
              value={recLicence}
              onChange={(e) => setRecLicence(e.target.value)}
              placeholder="Licence #"
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 font-mono text-xs text-white"
            />
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-bold text-slate-400">
              Manoeuvres Practised
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PDA_MANOEUVRES.slice(0, 6).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    setRecManoeuvres((prev) =>
                      prev.includes(m)
                        ? prev.filter((x) => x !== m)
                        : [...prev, m]
                    )
                  }
                  className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                    recManoeuvres.includes(m)
                      ? "border-highway bg-highway text-white"
                      : "border-slate-700 bg-slate-900 text-slate-300"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-bold text-slate-400">
              Behaviour Notes &amp; Rating ({recRating}/5)
            </p>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {BEHAVIOUR_TAG_PRESETS.watch.slice(0, 4).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setRecTags((prev) =>
                      prev.includes(tag)
                        ? prev.filter((x) => x !== tag)
                        : [...prev, tag]
                    )
                  }
                  className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${
                    recTags.includes(tag)
                      ? "border-pplate bg-pplate text-white"
                      : "border-slate-700 bg-slate-900 text-slate-300"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRecRating(n)}
                  className={`h-8 flex-1 rounded-lg font-mono text-xs font-black ${
                    recRating === n
                      ? "bg-lplate text-slate-950"
                      : "border border-slate-700 bg-slate-900 text-slate-400"
                  }`}
                >
                  {n}★
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={recNotes}
            onChange={(e) => setRecNotes(e.target.value)}
            placeholder="Short lesson feedback & next goal..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRecordModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="success">
              Sign Off &amp; Save
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: ASSIGN TASK */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={`Assign Task — ${student?.name ?? ""}`}
        borderAccent="blue"
      >
        <form onSubmit={handleAddTask} className="space-y-3">
          <select
            value={taskType}
            onChange={(e) => {
              const next = e.target.value as AllocatedTaskType;
              setTaskType(next);
              const p = TASK_PRESETS.find((x) => x.type === next);
              if (p) {
                setTaskTitle(p.title);
                setTaskDesc(p.desc);
              }
            }}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-white"
          >
            {TASK_PRESETS.map((p) => (
              <option key={p.type} value={p.type}>
                {p.label}
              </option>
            ))}
          </select>

          {taskType === "theory-category" && (
            <select
              value={taskCategory}
              onChange={(e) =>
                setTaskCategory(e.target.value as QuestionCategory)
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          <input
            type="text"
            required
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Task Title"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white"
          />
          <textarea
            rows={2}
            value={taskDesc}
            onChange={(e) => setTaskDesc(e.target.value)}
            placeholder="Instructions for student..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={taskPriority}
              onChange={(e) =>
                setTaskPriority(e.target.value as "High" | "Normal")
              }
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="High">High Priority</option>
              <option value="Normal">Normal Priority</option>
            </select>
            <input
              type="date"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTaskModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="info">
              Assign Task
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
