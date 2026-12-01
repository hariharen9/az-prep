"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import type { ExamQuestion } from "@/lib/content";
import { useProgress, recordExam } from "@/lib/progress";

type Phase = "setup" | "running" | "review";
type Mode = "quick" | "full";

const MODES: Record<Mode, { count: number; minutes: number; label: string }> = {
  quick: { count: 15, minutes: 20, label: "Quick drill" },
  full: { count: 40, minutes: 60, label: "Full simulation" },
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
  const [mode, setMode] = useState<Mode>("quick");
  const [picked, setPicked] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);

  // countdown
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

  function start(m: Mode) {
    setMode(m);
    const cfg = MODES[m];
    const pool =
      questions.length <= cfg.count
        ? shuffle(questions)
        : shuffle(questions).slice(0, cfg.count);
    setPicked(pool);
    setAnswers({});
    setFlagged(new Set());
    setSecondsLeft(cfg.minutes * 60);
    setStartedAt(Date.now());
    setPhase("running");
    window.scrollTo({ top: 0 });
  }

  function finish() {
    setPhase("review");
    const score = picked.reduce(
      (n, q, i) => n + (answers[i] === q.answer ? 1 : 0),
      0
    );
    if (picked.length > 0) recordExam(score, picked.length);
    window.scrollTo({ top: 0 });
  }

  if (questions.length < 5) {
    return (
      <div className="rounded-2xl border border-amber-800/60 bg-amber-950/30 p-8 text-center">
        <p className="text-lg font-semibold text-amber-300">
          Not enough questions yet
        </p>
        <p className="mt-2 text-sm text-slate-400">
          The content modules are still being written. Once lessons and quizzes
          are in place, the simulator will pull every question automatically.
        </p>
      </div>
    );
  }

  if (phase === "setup") return <Setup questions={questions} onStart={start} />;

  if (phase === "running")
    return (
      <Running
        picked={picked}
        mode={mode}
        answers={answers}
        setAnswers={setAnswers}
        flagged={flagged}
        setFlagged={setFlagged}
        secondsLeft={secondsLeft}
        onFinish={finish}
        onAbort={() => setPhase("setup")}
      />
    );

  return <Review picked={picked} answers={answers} startedAt={startedAt} onRestart={() => setPhase("setup")} />;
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
    for (const q of questions)
      map.set(q.moduleId, (map.get(q.moduleId) ?? 0) + 1);
    return [...map.entries()];
  }, [questions]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          🎓 Exam Simulator
        </h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-slate-400">
          Timed, randomized practice built from every quiz question in the
          course ({questions.length} questions across {byModule.length}{" "}
          modules). The real AZ-104 has 40–60 questions, 100 minutes and a
          700/1000 pass mark — so aim for 80%+ here before booking.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          onClick={() => onStart("quick")}
          className="card group p-7 text-left"
        >
          <p className="font-display text-xl font-semibold text-white transition-colors group-hover:text-sky-300">
            ⚡ Quick drill
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            15 random questions · 20 minutes · reviewed at the end
          </p>
          <p className="mt-4 text-xs font-medium text-sky-400 opacity-80 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
            Good for daily practice between lessons →
          </p>
        </button>
        <button
          onClick={() => onStart("full")}
          className="card group p-7 text-left"
        >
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
          Question pool by module
        </h2>
        <div className="flex flex-wrap gap-2 text-sm">
          {byModule.map(([id, count]) => (
            <span
              key={id}
              className="rounded-full border border-slate-700 bg-slate-800/60 px-3 py-1 text-slate-300"
            >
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
                <span className="text-slate-400">
                  {new Date(e.date).toLocaleString()}
                </span>
                <span className="flex items-center gap-3">
                  <span className="h-2 w-32 overflow-hidden rounded-full bg-slate-800">
                    <span
                      className={`block h-full ${
                        e.percent >= 80 ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                      style={{ width: `${e.percent}%` }}
                    />
                  </span>
                  <span
                    className={
                      e.percent >= 80 ? "text-emerald-400" : "text-amber-400"
                    }
                  >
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
  mode,
  answers,
  setAnswers,
  flagged,
  setFlagged,
  secondsLeft,
  onFinish,
  onAbort,
}: {
  picked: ExamQuestion[];
  mode: Mode;
  answers: Record<number, number>;
  setAnswers: (fn: (a: Record<number, number>) => Record<number, number>) => void;
  flagged: Set<number>;
  setFlagged: (fn: (s: Set<number>) => Set<number>) => void;
  secondsLeft: number;
  onFinish: () => void;
  onAbort: () => void;
}) {
  const [current, setCurrent] = useState(0);
  const q = picked[current];
  const answeredCount = Object.keys(answers).length;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const lowTime = secondsLeft < 120;

  return (
    <div className="space-y-4">
      {/* status bar */}
      <div className="sticky top-[72px] z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#070d18]/90 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-3 text-sm">
          <span
            className={`rounded-lg px-3 py-1 font-mono font-semibold ${
              lowTime ? "bg-rose-950 text-rose-400" : "bg-slate-800 text-sky-300"
            }`}
          >
            ⏱ {mm}:{ss}
          </span>
          <span className="text-slate-400">
            Question <strong className="text-white">{current + 1}</strong> /{" "}
            {picked.length}
          </span>
          <span className="hidden text-slate-500 sm:inline">
            · {answeredCount} answered
          </span>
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
                ? "border-amber-600 bg-amber-950/50 text-amber-400"
                : "border-slate-700 text-slate-400 hover:text-white"
            }`}
          >
            ⚑ {flagged.has(current) ? "Flagged" : "Flag for review"}
          </button>
          <button
            onClick={onFinish}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500"
          >
            Finish exam
          </button>
          <button
            onClick={onAbort}
            className="rounded-lg px-2 py-1.5 text-xs text-slate-500 transition hover:text-rose-400"
            title="Abandon attempt"
          >
            ✕
          </button>
        </div>
      </div>

      {/* question */}
      <div className="card p-6 sm:p-7">
        <p className="font-medium text-slate-100">
          <span className="mr-2 text-sky-500">Q{current + 1}.</span>
          {q.question}
        </p>
        <div className="mt-4 space-y-2">
          {q.options.map((opt, oi) => {
            const isPicked = answers[current] === oi;
            return (
              <label
                key={oi}
                className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition cursor-pointer ${
                  isPicked
                    ? "border-sky-500 bg-sky-950/40"
                    : "border-slate-700 bg-slate-900/60 hover:border-sky-600"
                }`}
              >
                <input
                  type="radio"
                  name={`exam-q-${current}`}
                  className="mt-0.5 accent-sky-500"
                  checked={isPicked}
                  onChange={() =>
                    setAnswers((a) => ({ ...a, [current]: oi }))
                  }
                />
                <span className="text-slate-200">{opt}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* navigator */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
        <div className="flex flex-wrap gap-1.5">
          {picked.map((_, i) => {
            const answered = answers[i] !== undefined;
            const isFlagged = flagged.has(i);
            return (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`h-8 w-8 rounded-md text-xs font-medium transition ${
                  i === current
                    ? "ring-2 ring-sky-400"
                    : ""
                } ${
                  isFlagged
                    ? "bg-amber-900/60 text-amber-300"
                    : answered
                    ? "bg-sky-900/70 text-sky-300"
                    : "bg-slate-800 text-slate-500"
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
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:text-white disabled:opacity-30"
          >
            ← Previous
          </button>
          <button
            onClick={() =>
              setCurrent((c) => Math.min(picked.length - 1, c + 1))
            }
            disabled={current === picked.length - 1}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-500 disabled:opacity-30"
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
  answers,
  startedAt,
  onRestart,
}: {
  picked: ExamQuestion[];
  answers: Record<number, number>;
  startedAt: number;
  onRestart: () => void;
}) {
  const score = picked.reduce(
    (n, q, i) => n + (answers[i] === q.answer ? 1 : 0),
    0
  );
  const percent = picked.length ? Math.round((score / picked.length) * 100) : 0;
  const pass = percent >= 70; // ~700/1000
  const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60000));

  return (
    <div className="space-y-6">
      <header
        className={`card relative overflow-hidden p-10 text-center ${
          pass ? "border-emerald-400/25" : "border-amber-400/25"
        }`}
      >
        <div
          className={`pointer-events-none absolute left-1/2 top-0 h-56 w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl ${
            pass ? "bg-emerald-500/15" : "bg-amber-500/15"
          }`}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 18 }}
          className="relative"
        >
          <p className="font-display text-6xl font-bold tabular-nums">
            <span className={pass ? "text-emerald-400" : "text-amber-400"}>
              {percent}%
            </span>
          </p>
        </motion.div>
        <p className="mt-3 font-display text-lg font-semibold text-white">
          {score} / {picked.length} correct · completed in {minutes} min
        </p>
        <p className="mt-1 text-sm text-slate-400">
          {pass
            ? "Above the 700/1000 pass line — you are on track. Keep drilling for margin."
            : "Below the 700/1000 pass line. Review the explanations below, then retake."}
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <button
            onClick={onRestart}
            className="btn btn-primary px-6 py-3"
          >
            ↻ New attempt
          </button>
          <Link
            href="/"
            className="btn btn-ghost px-6 py-3"
          >
            Back to dashboard
          </Link>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Review every answer</h2>
        {picked.map((q, i) => {
          const correct = answers[i] === q.answer;
          return (
            <div
              key={i}
              className={`rounded-xl border p-4 ${
                correct
                  ? "border-slate-800 bg-slate-950/40"
                  : "border-rose-900/50 bg-rose-950/20"
              }`}
            >
              <p className="font-medium text-slate-100">
                <span className="mr-2">{correct ? "✅" : "❌"}</span>
                Q{i + 1}. {q.question}
              </p>
              <div className="mt-2 space-y-1 text-sm">
                {q.options.map((opt, oi) => (
                  <p
                    key={oi}
                    className={
                      oi === q.answer
                        ? "text-emerald-400"
                        : oi === answers[i]
                        ? "text-rose-400"
                        : "text-slate-500"
                    }
                  >
                    {oi === q.answer
                      ? "✓ "
                      : oi === answers[i]
                      ? "✗ "
                      : "  "}
                    {opt}
                  </p>
                ))}
              </div>
              <p className="mt-2 text-sm text-slate-400">
                <span className="font-semibold text-sky-400">Why:</span>{" "}
                {q.explanation}
              </p>
              <Link
                href={`/learn/${q.moduleId}/${q.lessonSlug}`}
                className="mt-2 inline-block text-xs text-sky-500 underline underline-offset-2 hover:text-sky-400"
              >
                Review lesson: {q.lessonTitle}
              </Link>
            </div>
          );
        })}
      </section>
    </div>
  );
}
