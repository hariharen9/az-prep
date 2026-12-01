"use client";

import Link from "next/link";
import type { ModuleData } from "@/lib/content";
import { useProgress } from "@/lib/progress";

function lessonId(moduleId: string, slug: string) {
  return `${moduleId}/${slug}`;
}

/** Overall progress bar + per-module stats, shown under the hero. */
export function ProgressRing({ modules }: { modules: ModuleData[] }) {
  const progress = useProgress();
  const allLessons = modules.flatMap((m) => m.lessons);
  const done = allLessons.filter(
    (l) => progress.completed[lessonId(l.moduleId, l.slug)]
  ).length;
  const percent =
    allLessons.length === 0
      ? 0
      : Math.round((done / allLessons.length) * 100);
  const quizzesTaken = allLessons.filter(
    (l) => progress.quizScores[lessonId(l.moduleId, l.slug)]
  ).length;

  if (allLessons.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Your progress</h2>
          <p className="mt-1 text-sm text-slate-400">
            {done} of {allLessons.length} lessons complete · {quizzesTaken}{" "}
            quizzes taken
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-3 w-56 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-500 transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="w-12 text-right text-sm font-semibold text-sky-400">
            {percent}%
          </span>
        </div>
      </div>
    </section>
  );
}

/** Module card on the dashboard. */
export function ModuleProgressCard({ module }: { module: ModuleData }) {
  const progress = useProgress();
  const done = module.lessons.filter(
    (l) => progress.completed[lessonId(module.id, l.slug)]
  ).length;
  const percent =
    module.lessons.length === 0
      ? 0
      : Math.round((done / module.lessons.length) * 100);
  const complete = percent === 100;
  const nextLesson =
    module.lessons.find((l) => !progress.completed[lessonId(module.id, l.slug)]) ??
    module.lessons[0];

  return (
    <Link
      href={`/learn/${module.id}`}
      className="group rounded-2xl border border-slate-800 bg-slate-900/40 p-5 transition hover:border-sky-700/60 hover:bg-slate-900/70"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-800/80 text-2xl">
            {module.icon}
          </span>
          <div>
            <h3 className="font-semibold text-white group-hover:text-sky-300">
              {module.title}
            </h3>
            <p className="text-xs text-slate-400">{module.subtitle}</p>
          </div>
        </div>
        {complete ? (
          <span className="rounded-full bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-400">
            ✓ Done
          </span>
        ) : (
          <span className="rounded-full border border-slate-700 px-2.5 py-1 text-xs text-slate-400">
            {module.examWeight}
          </span>
        )}
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-slate-400">
        {module.description}
      </p>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all ${
              complete
                ? "bg-emerald-500"
                : "bg-gradient-to-r from-sky-500 to-blue-500"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="text-xs text-slate-400">
          {done}/{module.lessons.length} lessons · {module.questionCount} Qs
        </span>
      </div>
      {nextLesson && !complete && (
        <p className="mt-2 truncate text-xs text-sky-500/90">
          Next: {nextLesson.title} →
        </p>
      )}
    </Link>
  );
}
