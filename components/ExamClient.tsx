"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { getAllQuestions, type ExamQuestion } from "@/lib/content";
import { useProgress, recordExam } from "@/lib/progress";
import {
  hasResponse,
  isResponseCorrect,
  questionPoints,
  type Response,
} from "@/lib/quiz";
import { QuestionView, TypeBadge } from "@/components/QuestionView";

type Phase = "setup" | "running" | "review";
type Mode = "quick" | "full";

const MODES: Record<Mode, { count: number; minutes: number }> = {
  quick: { count: 15, minutes: 20 },
  full: { count: 40, minutes: 60 },
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function ExamClient({ questions }: { questions: ExamQuestion[] }) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [picked, setPicked] = useState<ExamQuestion[]>([]);
  const [responses, setResponses] = useState<Record<number, Response>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          finish();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const totalPoints = picked.reduce((n, e) => n + questionPoints(e.q), 0);

  function start(mode: Mode) {
    const cfg = MODES[mode];
    // balance the mix: try to include every question type in each attempt
    const byType = new Map<string, ExamQuestion[]>();
    for (const q of questions) {
      const arr = byType.get(q.q.type) ?? [];
      arr.push(q);
      byType.set(q.q.type, arr);
    }
    const mixed: ExamQuestion[] = [];
    let guard = 0;
    while (mixed.length < cfg.count && guard++ < 500) {
      for (const arr of byType.values()) {
        if (mixed.length >= cfg.count) break;
        const remaining = arr.filter((q) => !mixed.includes(q));
        if (remaining.length > 0) mixed.push(remaining[0]);
      }
    }
    setPicked(shuffle(mixed));
    setResponses({});
    setFlagged(new Set());
    setSecondsLeft(cfg.minutes * 60);
    setStartedAt(Date.now());
    setPhase("running");
    window.scrollTo({ top: 0 });
  }

  function finish() {
    setPhase("review");
    const score = picked.reduce(
      (n, e, i) => n + (isResponseCorrect(e.q, responses[i]) ? questionPoints(e.q) : 0),
      0
    );
    if (picked.length > 0) recordExam(score, totalPoints);
    window.scrollTo({ top: 0 });
  }

  if (questions.length < 5) {
    return (
      <div className="card p-8 text-center">
        <p className="font-display text-lg font-semibold text-amber-300">
          Not enough questions yet
        </p>
        <p className="mt-2 text-sm text-slate-400">
          Content modules are still being written. The simulator pulls every
          question automatically once they are in place.
        </p>
      </div>
    );
  }

  if (phase === "setup") return <Setup questions={questions} onStart={start} />;

  if (phase === "running")
    return (
      <Running
        picked={picked}
        responses={responses}
        setResponses={setResponses}
        flagged={flagged}
        setFlagged={setFlagged}
        secondsLeft={secondsLeft}
        onFinish={finish}
        onAbort={() => setPhase("setup")}
      />
    );

  return (
    <Review
      picked={picked}
      responses={responses}
      totalPoints={totalPoints}
      startedAt={startedAt}
      onRestart={() => setPhase("setup")}
    />
  );
}

/* ---------------- setup ---------------- */

function Setup({
  questions,
  onStart,
}: {
  questions: ExamQuestion[];
  onStart: (m: Mode) => void;
}) {
  const progress = useProgress();
  const byModule = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) map.set(q.moduleId, (map.get(q.moduleId) ?? 0) + 1);
    return [...map.entries()];
  }, [questions]);
  const byType = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) map.set(q.q.type, (map.get(q.q.type) ?? 0) + 1);
    return [...map.entries()];
  }, [questions]);

  const typeLabels: Record<string, string> = {
    mcq: "Single choice",
    multi: "Multiple select",
    order: "Drag & drop (order)",
    match: "Drag & drop (match)",
    yesno: "Yes/No series (lesson quizzes)",
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          🎓 Exam Simulator
        </h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-slate-400">
          Timed, randomized practice from every question in the course (
          {questions.length} items across {byModule.length} modules) — including
          multi-select and drag-and-drop items. The real AZ-104 has 40–60
          questions, 100 minutes and a 700/1000 pass mark — aim for 80%+ here
          before booking.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <button onClick={() => onStart("quick")} className="card group p-7 text-left">
          <p className="font-display text-xl font-semibold text-white transition-colors group-hover:text-emerald-300">
            ⚡ Quick drill
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            15 random questions · 20 minutes · reviewed at the end
          </p>
          <p className="mt-4 text-xs font-medium text-emerald-400 opacity-80 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
            Good for daily practice between lessons →
          </p>
        </button>
        <button onClick={() => onStart("full")} className="card group p-7 text-left">
          <p className="font-display text-xl font-semibold text-white transition-colors group-hover:text-emerald-300">
            🏆 Full simulation
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            40 random questions · 60 minutes · exam pacing, flag questions,
            countdown timer
          </p>
          <p className="mt-4 text-xs font-medium text-emerald-400 opacity-80 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
            Take when all modules are complete →
          </p>
        </button>
      </div>

      <section className="card p-6">
        <h2 className="mb-3 font-display text-lg font-semibold text-white">
          Question pool
        </h2>
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {byType.map(([type, count]) => (
            <span key={type} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-slate-300">
              {typeLabels[type] ?? type} · {count}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {byModule.map(([id, count]) => (
            <span key={id} className="rounded-full border border-white/10 px-3 py-1 text-slate-500">
              {id} · {count} Qs
            </span>
          ))}
        </div>
      </section>

      {progress.exams.length > 0 && (
        <section className="card p-6">
          <h2 className="mb-3 font-display text-lg font-semibold text-white">
            Previous attempts
          </h2>
          <ul className="space-y-2 text-sm">
            {progress.exams.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-4">
                <span className="text-slate-400">{new Date(e.date).toLocaleString()}</span>
                <span className="flex items-center gap-3">
                  <span className="h-2 w-32 overflow-hidden rounded-full bg-slate-800">
                    <span
                      className={`block h-full ${e.percent >= 80 ? "bg-emerald-400" : "bg-amber-400"}`}
                      style={{ width: `${e.percent}%` }}
                    />
                  </span>
                  <span className={e.percent >= 80 ? "text-emerald-400" : "text-amber-400"}>
                    {e.score}/{e.total} ({e.percent}%)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ---------------- running ---------------- */

function Running({
  picked,
  responses,
  setResponses,
  flagged,
  setFlagged,
  secondsLeft,
  onFinish,
  onAbort,
}: {
  picked: ExamQuestion[];
  responses: Record<number, Response>;
  setResponses: (fn: (a: Record<number, Response>) => Record<number, Response>) => void;
  flagged: Set<number>;
  setFlagged: (fn: (s: Set<number>) => Set<number>) => void;
  secondsLeft: number;
  onFinish: () => void;
  onAbort: () => void;
}) {
  const [current, setCurrent] = useState(0);
  const [ynPointer, setYnPointer] = useState(0);
  const item = picked[current];
  const q = item.q;
  const answeredCount = picked.filter((e, i) => hasResponse(e.q, responses[i])).length;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const lowTime = secondsLeft < 120;

  useEffect(() => setYnPointer(0), [current]);

  return (
    <div className="space-y-4">
      <div className="sticky top-[72px] z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#061109]/90 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-3 text-sm">
          <span className={`rounded-lg px-3 py-1 font-mono font-semibold ${lowTime ? "animate-pulse bg-rose-500/15 text-rose-400" : "bg-white/[0.06] text-emerald-300"}`}>
            ⏱ {mm}:{ss}
          </span>
          <span className="text-slate-400">
            Item <strong className="text-white">{current + 1}</strong> / {picked.length}
          </span>
          <span className="hidden text-slate-500 sm:inline">· {answeredCount} answered</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              setFlagged((s) => {
                const n = new Set(s);
                if (n.has(current)) n.delete(current);
                else n.add(current);
                return n;
              })
            }
            className={`rounded-lg border px-3 py-1.5 text-xs transition ${
              flagged.has(current)
                ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
                : "border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            ⚑ {flagged.has(current) ? "Flagged" : "Flag for review"}
          </button>
          <button onClick={onFinish} className="btn btn-primary px-4 py-1.5 text-xs">
            Finish exam
          </button>
          <button onClick={onAbort} className="rounded-lg px-2 py-1.5 text-xs text-slate-500 transition hover:text-rose-400" title="Abandon attempt">
            ✕
          </button>
        </div>
      </div>

      <div className="card p-6 sm:p-7">
        <div className="flex items-center gap-2.5">
          <span className="inline-grid h-6 w-6 place-items-center rounded-md bg-emerald-400/10 text-xs font-bold text-emerald-400">
            {current + 1}
          </span>
          <TypeBadge type={q.type} />
        </div>
        <p className="mt-3 font-medium leading-relaxed text-slate-100">{q.question}</p>
        <QuestionView
          question={q}
          seed={`exam-${item.key}`}
          response={responses[current]}
          onChange={(r) => setResponses((s) => ({ ...s, [current]: r }))}
          yesNoIndex={ynPointer}
          onYesNoNavigate={(dir) =>
            setYnPointer((p) =>
              Math.min(Math.max(0, p + dir), q.type === "yesno" ? q.statements.length - 1 : 0)
            )
          }
          onYesNoAnswer={(ans) =>
            setResponses((s) => {
              const arr = [...(Array.isArray(s[current]) && s[current]!.every((x) => typeof x === "string") ? (s[current] as ("Yes" | "No")[]) : [])];
              arr[ynPointer] = ans;
              return { ...s, [current]: arr };
            })
          }
        />
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap gap-1.5">
          {picked.map((e, i) => {
            const answered = hasResponse(e.q, responses[i]);
            const isFlagged = flagged.has(i);
            return (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`h-8 w-8 rounded-md text-xs font-medium transition ${
                  i === current ? "ring-2 ring-emerald-400" : ""
                } ${
                  isFlagged
                    ? "bg-amber-400/15 text-amber-300"
                    : answered
                    ? "bg-emerald-400/15 text-emerald-300"
                    : "bg-white/[0.05] text-slate-500"
                } hover:brightness-125`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex justify-between">
          <button
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
            disabled={current === 0}
            className="btn btn-ghost px-4 py-2 text-sm disabled:opacity-30"
          >
            ← Previous
          </button>
          <button
            onClick={() => setCurrent((c) => Math.min(picked.length - 1, c + 1))}
            disabled={current === picked.length - 1}
            className="btn btn-primary px-4 py-2 text-sm disabled:opacity-30"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- review ---------------- */

function Review({
  picked,
  responses,
  totalPoints,
  startedAt,
  onRestart,
}: {
  picked: ExamQuestion[];
  responses: Record<number, Response>;
  totalPoints: number;
  startedAt: number;
  onRestart: () => void;
}) {
  const score = picked.reduce(
    (n, e, i) => n + (isResponseCorrect(e.q, responses[i]) ? questionPoints(e.q) : 0),
    0
  );
  const percent = totalPoints ? Math.round((score / totalPoints) * 100) : 0;
  const pass = percent >= 70;
  const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60000));

  return (
    <div className="space-y-6">
      <header className={`card relative overflow-hidden p-10 text-center ${pass ? "border-emerald-400/25" : "border-amber-400/25"}`}>
        <div className={`pointer-events-none absolute left-1/2 top-0 h-56 w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl ${pass ? "bg-emerald-500/15" : "bg-amber-500/15"}`} />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 18 }}
          className="relative"
        >
          <p className="font-display text-6xl font-bold tabular-nums">
            <span className={pass ? "text-emerald-400" : "text-amber-400"}>{percent}%</span>
          </p>
        </motion.div>
        <p className="mt-3 font-display text-lg font-semibold text-white">
          {score} / {totalPoints} points · completed in {minutes} min
        </p>
        <p className="mt-1 text-sm text-slate-400">
          {pass
            ? "Above the 700/1000 pass line — you are on track. Keep drilling for margin."
            : "Below the 700/1000 pass line. Review the explanations below, then retake."}
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <button onClick={onRestart} className="btn btn-primary px-6 py-3">
            ↻ New attempt
          </button>
          <Link href="/" className="btn btn-ghost px-6 py-3">
            Back to dashboard
          </Link>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">Review every answer</h2>
        {picked.map((e, i) => {
          const correct = isResponseCorrect(e.q, responses[i]);
          return (
            <div
              key={i}
              className={`rounded-2xl border p-5 ${
                correct ? "border-white/10 bg-white/[0.02]" : "border-rose-400/30 bg-rose-400/[0.05]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span>{correct ? "✅" : "❌"}</span>
                <TypeBadge type={e.q.type} />
              </div>
              <p className="mt-2.5 font-medium leading-relaxed text-slate-100">
                {e.q.question}
              </p>
              <QuestionView
                question={e.q}
                seed={`exam-${e.key}`}
                response={responses[i]}
                onChange={() => {}}
                reveal
              />
              <Link
                href={`/learn/${e.moduleId}/${e.lessonSlug}`}
                className="mt-3 inline-block text-xs text-emerald-500 underline underline-offset-2 hover:text-emerald-400"
              >
                Review lesson: {e.lessonTitle}
              </Link>
            </div>
          );
        })}
      </section>
    </div>
  );
}
