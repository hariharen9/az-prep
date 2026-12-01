"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Quiz } from "@/lib/content";
import { recordQuiz } from "@/lib/progress";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Animated circular score, shown after submitting a quiz. */
function ScoreRing({ percent, pass }: { percent: number; pass: boolean }) {
  const size = 54;
  const stroke = 5;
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
          stroke={pass ? "#34d399" : "#fbbf24"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * percent) / 100 }}
          transition={{ duration: 1, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-[13px] font-bold tabular-nums text-white">
          {percent}%
        </span>
      </div>
    </div>
  );
}

export function QuizView({ quiz, lessonId }: { quiz: Quiz; lessonId: string }) {
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const questions = quiz.questions;
  const answeredAll = questions.every((_, i) => selected[i] !== undefined);
  const score = questions.reduce(
    (n, q, i) => n + (selected[i] === q.answer ? 1 : 0),
    0
  );
  const percent = Math.round((score / questions.length) * 100);
  const pass = percent >= 80;

  function submit() {
    setSubmitted(true);
    recordQuiz(lessonId, score, questions.length);
  }

  function retry() {
    setSelected({});
    setSubmitted(false);
    document.getElementById("quiz")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <section id="quiz" className="card scroll-mt-24 p-6 sm:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            ❓ Knowledge check
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {questions.length} questions · pass at 80%
          </p>
        </div>
        <AnimatePresence>
          {submitted && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5"
            >
              <ScoreRing percent={percent} pass={pass} />
              <div>
                <p className={`text-sm font-semibold ${pass ? "text-emerald-400" : "text-amber-400"}`}>
                  {score}/{questions.length} correct
                </p>
                <p className="text-xs text-slate-500">
                  {pass ? "Ready to move on 🎉" : "Review the lesson and retake"}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-5">
        {questions.map((q, qi) => (
          <motion.fieldset
            key={qi}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-30px" }}
            transition={{ duration: 0.45, delay: Math.min(qi * 0.05, 0.35), ease: EASE }}
            className="rounded-2xl border border-white/10 bg-white/[0.02] p-5"
          >
            <p className="font-medium leading-relaxed text-slate-100">
              <span className="mr-2.5 inline-grid h-6 w-6 place-items-center rounded-md bg-sky-400/10 text-xs font-bold text-sky-400">
                {qi + 1}
              </span>
              {q.question}
            </p>
            <div className="mt-4 space-y-2">
              {q.options.map((opt, oi) => {
                const isPicked = selected[qi] === oi;
                const isCorrect = q.answer === oi;
                let cls =
                  "border-white/10 bg-white/[0.02] hover:border-sky-400/40 hover:bg-sky-400/[0.05] cursor-pointer";
                if (submitted && isCorrect)
                  cls = "border-emerald-400/50 bg-emerald-400/[0.08]";
                else if (submitted && isPicked)
                  cls = "border-rose-400/50 bg-rose-400/[0.07]";
                else if (submitted) cls = "border-white/5 opacity-50";
                else if (isPicked) cls = "border-sky-400/60 bg-sky-400/[0.08]";
                return (
                  <motion.label
                    key={oi}
                    whileTap={!submitted ? { scale: 0.985 } : undefined}
                    className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm transition-all duration-200 ${cls}`}
                  >
                    <input
                      type="radio"
                      name={`q-${qi}`}
                      className="mt-0.5 accent-sky-400"
                      checked={isPicked}
                      disabled={submitted}
                      onChange={() => setSelected((s) => ({ ...s, [qi]: oi }))}
                    />
                    <span className="text-slate-300">
                      {submitted && isCorrect && (
                        <span className="mr-1.5 font-bold text-emerald-400">✓</span>
                      )}
                      {submitted && isPicked && !isCorrect && (
                        <span className="mr-1.5 font-bold text-rose-400">✗</span>
                      )}
                      {opt}
                    </span>
                  </motion.label>
                );
              })}
            </div>
            <AnimatePresence>
              {submitted && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.4, delay: 0.15, ease: EASE }}
                  className="mt-3 overflow-hidden rounded-xl border border-sky-400/15 bg-sky-400/[0.05] p-3.5 text-sm leading-relaxed text-slate-300"
                >
                  <span className="font-semibold text-sky-300">Why:</span>{" "}
                  {q.explanation}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.fieldset>
        ))}
      </div>

      <div className="mt-6">
        {!submitted ? (
          <button onClick={submit} disabled={!answeredAll} className="btn btn-primary px-6 py-3 disabled:cursor-not-allowed disabled:opacity-40">
            {answeredAll
              ? "Check answers"
              : `Answer all questions (${Object.keys(selected).length}/${questions.length})`}
          </button>
        ) : (
          <button onClick={retry} className="btn btn-ghost px-6 py-3">
            ↻ Retake quiz
          </button>
        )}
      </div>
    </section>
  );
}
