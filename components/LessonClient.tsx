"use client";

import { useState } from "react";
import type { Quiz } from "@/lib/content";
import {
  useProgress,
  markComplete,
  markIncomplete,
  recordQuiz,
} from "@/lib/progress";
import { QuizView } from "@/components/Quiz";

export function LessonClient({
  lessonId,
  quiz,
  prevHref,
  nextHref,
  prevTitle,
  nextTitle,
}: {
  lessonId: string;
  quiz: Quiz | null;
  prevHref: string | null;
  nextHref: string | null;
  prevTitle: string | null;
  nextTitle: string | null;
}) {
  const progress = useProgress();
  const done = Boolean(progress.completed[lessonId]);

  return (
    <div className="space-y-8">
      {quiz && <QuizView quiz={quiz} lessonId={lessonId} />}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6">
        <button
          onClick={() =>
            done ? markIncomplete(lessonId) : markComplete(lessonId)
          }
          className={`rounded-lg px-5 py-2.5 font-medium transition ${
            done
              ? "border border-emerald-700 bg-emerald-950/50 text-emerald-400 hover:bg-emerald-900/50"
              : "bg-sky-600 text-white hover:bg-sky-500"
          }`}
        >
          {done ? "✓ Completed — undo" : "Mark lesson as complete"}
        </button>
        <div className="flex gap-3">
          {prevHref && (
            <a
              href={prevHref}
              className="max-w-[45vw] rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:border-sky-600 hover:text-white"
            >
              ← {prevTitle && <span className="hidden sm:inline">{prevTitle}</span>}
              <span className="sm:hidden">Previous</span>
            </a>
          )}
          {nextHref ? (
            <a
              href={nextHref}
              className="max-w-[45vw] truncate rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sky-500"
            >
              {nextTitle && <span className="hidden sm:inline">{nextTitle}</span>}
              <span className="sm:hidden">Next lesson</span>
              <span className="hidden sm:inline"> →</span>
            </a>
          ) : (
            <a
              href="/exam"
              className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500"
            >
              🎓 Try the exam simulator →
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
