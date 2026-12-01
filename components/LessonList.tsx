"use client";

import Link from "next/link";
import { motion } from "framer-motion";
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
          <motion.li
            key={lesson.slug}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5, delay: Math.min(i * 0.04, 0.4), ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href={`/learn/${moduleId}/${lesson.slug}`}
              className="card group flex items-start gap-4 p-5"
            >
              <span
                className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border font-display text-sm font-bold transition-all duration-300 ${
                  done
                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-400"
                    : "border-white/10 bg-white/[0.04] text-slate-500 group-hover:border-emerald-400/40 group-hover:bg-emerald-400/10 group-hover:text-emerald-300"
                }`}
              >
                {done ? "✓" : lesson.order || i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display font-medium text-slate-100 transition-colors group-hover:text-emerald-300">
                  {lesson.title}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">
                  {lesson.description}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600">
                  <span className="rounded-md bg-white/[0.04] px-2 py-0.5">
                    ⏱ {lesson.duration} min
                  </span>
                  {lesson.quizCount > 0 && (
                    <span className="rounded-md bg-white/[0.04] px-2 py-0.5">
                      ❓ {lesson.quizCount} questions
                      {quiz
                        ? ` · best ${quiz.score}/${quiz.total}`
                        : ""}
                    </span>
                  )}
                </div>
              </div>
              <span className="mt-2 text-slate-700 transition-all duration-300 group-hover:translate-x-1 group-hover:text-emerald-400">
                →
              </span>
            </Link>
          </motion.li>
        );
      })}
    </ol>
  );
}
