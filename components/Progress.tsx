"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { ModuleData } from "@/lib/content";
import { useProgress } from "@/lib/progress";

function lessonId(moduleId: string, slug: string) {
  return `${moduleId}/${slug}`;
}

/** Animated SVG progress ring used for overall progress. */
export function ProgressRing({ percent, size = 92 }: { percent: number; size?: number }) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.15)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * percent) / 100 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#2dd4bf" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-display text-lg font-bold text-white" style={{ fontVariantNumeric: "tabular-nums" }}>
          {percent}%
        </span>
      </div>
    </div>
  );
}

/** Overall progress strip below the hero. */
export function OverallProgress({ modules }: { modules: ModuleData[] }) {
  const progress = useProgress();
  const allLessons = modules.flatMap((m) => m.lessons);
  const done = allLessons.filter(
    (l) => progress.completed[lessonId(l.moduleId, l.slug)]
  ).length;
  const percent =
    allLessons.length === 0 ? 0 : Math.round((done / allLessons.length) * 100);
  const quizzesTaken = allLessons.filter(
    (l) => progress.quizScores[lessonId(l.moduleId, l.slug)]
  ).length;

  if (allLessons.length === 0) return null;

  return (
    <section className="card flex flex-wrap items-center justify-between gap-6 p-6 sm:p-7">
      <div className="flex items-center gap-5">
        <ProgressRing percent={percent} />
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Your progress
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {done} of {allLessons.length} lessons complete
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {quizzesTaken} knowledge checks taken
            {percent === 100 && " · 🏆 course finished!"}
          </p>
        </div>
      </div>
      <div className="hidden h-2 flex-1 min-w-[180px] max-w-md overflow-hidden rounded-full bg-slate-800/70 sm:block">
        <motion.div
          className="bar-shine h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-500"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </section>
  );
}

/** Module card on the dashboard. */
export function ModuleProgressCard({
  module,
  index,
}: {
  module: ModuleData;
  index: number;
}) {
  const progress = useProgress();
  const done = module.lessons.filter(
    (l) => progress.completed[lessonId(module.id, l.slug)]
  ).length;
  const percent =
    module.lessons.length === 0 ? 0 : Math.round((done / module.lessons.length) * 100);
  const complete = percent === 100;
  const nextLesson =
    module.lessons.find(
      (l) => !progress.completed[lessonId(module.id, l.slug)]
    ) ?? module.lessons[0];

  return (
    <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
      <Link
        href={`/learn/${module.id}`}
        className="card group block h-full p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="relative grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/[0.03] text-2xl shadow-inner transition-transform duration-300 group-hover:scale-110">
              {module.icon}
            </span>
            <div>
              <span className="font-display text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                Module {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-[17px] font-semibold leading-snug text-white transition-colors group-hover:text-emerald-300">
                {module.title}
              </h3>
            </div>
          </div>
          {complete ? (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
              ✓ Done
            </span>
          ) : (
            <span className="whitespace-nowrap rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-500">
              {module.examWeight}
            </span>
          )}
        </div>

        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-slate-400">
          {module.description}
        </p>

        <div className="mt-5 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800/80">
            <motion.div
              className={`h-full rounded-full ${
                complete
                  ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                  : "bar-shine bg-gradient-to-r from-emerald-500 to-teal-500"
              }`}
              initial={{ width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <span className="whitespace-nowrap text-xs tabular-nums text-slate-500">
            {done}/{module.lessons.length} · {module.questionCount} Qs
          </span>
        </div>

        {nextLesson && !complete && (
          <p className="mt-3 truncate text-xs text-emerald-500/80 transition-colors group-hover:text-emerald-400">
            Next up: {nextLesson.title} →
          </p>
        )}
      </Link>
    </motion.div>
  );
}
