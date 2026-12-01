"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress";

export interface LessonListItem {
  slug: string;
  title: string;
  description: string;
  duration: number;
  order: number;
  quizCount: number;
}

export function LessonList({
  moduleId,
  lessons,
}: {
  moduleId: string;
  lessons: LessonListItem[];
}) {
  const progress = useProgress();

  return (
    <ol className="space-y-3">
      {lessons.map((lesson, i) => {
        const id = `${moduleId}/${lesson.slug}`;
        const done = Boolean(progress.completed[id]);
        const quiz = progress.quizScores[id];
        return (
          <li key={lesson.slug}>
            <Link
              href={`/learn/${moduleId}/${lesson.slug}`}
              className="group flex items-start gap-4 rounded-xl border border-slate-800 bg-slate-900/40 p-4 transition hover:border-sky-700/60 hover:bg-slate-900/70"
            >
              <span
                className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                  done
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-slate-800 text-slate-400 group-hover:text-sky-300"
                }`}
              >
                {done ? "✓" : lesson.order || i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-medium text-white group-hover:text-sky-300">
                  {lesson.title}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-sm text-slate-400">
                  {lesson.description}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>⏱ {lesson.duration} min</span>
                  {lesson.quizCount > 0 && (
                    <span>
                      · ❓ {lesson.quizCount} questions
                      {quiz
                        ? ` · last score ${quiz.score}/${quiz.total}`
                        : ""}
                    </span>
                  )}
                </div>
              </div>
              <span className="mt-1 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-sky-400">
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
