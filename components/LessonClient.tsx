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
  const [celebrate, setCelebrate] = useState(false);

  function toggle() {
    if (done) {
      markIncomplete(lessonId);
      return;
    }
    markComplete(lessonId);
    setCelebrate(true);
    setTimeout(() => setCelebrate(false), 1600);
  }

  return (
    <div className="space-y-10">
      {quiz && <QuizView quiz={quiz} lessonId={lessonId} />}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/5 pt-8">
        <div className="relative">
          <button
            onClick={toggle}
            className={`btn px-6 py-3 ${
              done
                ? "border border-emerald-400/30 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/15"
                : "btn-primary"
            }`}
          >
            {done ? "✓ Completed — undo" : "Mark lesson as complete"}
          </button>
          {celebrate && (
            <span className="pointer-events-none absolute -right-2 -top-3 animate-[float_1.6s_ease-in-out] text-lg">
              🎉
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          {prevHref && (
            <a href={prevHref} className="btn btn-ghost px-4 py-2.5 text-sm">
              ← <span className="hidden max-w-[220px] truncate sm:inline">{prevTitle}</span>
              <span className="sm:hidden">Previous</span>
            </a>
          )}
          {nextHref ? (
            <a
              href={nextHref}
              className="btn btn-primary max-w-[45vw] px-4 py-2.5 text-sm"
            >
              <span className="hidden max-w-[220px] truncate sm:inline">{nextTitle}</span>
              <span className="sm:hidden">Next lesson</span>
              <span className="hidden sm:inline">→</span>
            </a>
          ) : (
            <a href="/exam" className="btn btn-primary px-5 py-2.5 text-sm">
              🎓 Try the exam simulator →
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
