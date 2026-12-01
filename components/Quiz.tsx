"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Quiz } from "@/lib/content";
import { recordQuiz } from "@/lib/progress";
import {
  hasResponse,
  isResponseCorrect,
  questionPoints,
  type Response,
} from "@/lib/quiz";
import { QuestionView } from "@/components/QuestionView";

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
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={pass ? "#34d399" : "#fbbf24"}
          strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * percent) / 100 }}
          transition={{ duration: 1, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-[13px] font-bold tabular-nums text-white">{percent}%</span>
      </div>
    </div>
  );
}

/** Multi-tab case study scenario panel. */
function CaseStudyPanel({ cs }: { cs: NonNullable<Quiz["caseStudy"]> }) {
  const [tab, setTab] = useState(0);
  return (
    <section className="card overflow-hidden">
      <div className="border-b border-white/10 bg-gradient-to-r from-emerald-400/[0.07] to-transparent px-6 py-5">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300/90">
          Case study
        </span>
        <h3 className="mt-1 font-display text-xl font-semibold text-white">{cs.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{cs.scenario}</p>
      </div>
      <div className="flex gap-1 border-b border-white/10 px-4 pt-2">
        {cs.tabs.map((t, i) => (
          <button
            key={t.name}
            onClick={() => setTab(i)}
            className={`rounded-t-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
              tab === i
                ? "border-b-2 border-emerald-400 bg-white/[0.04] text-white"
                : "border-b-2 border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
      <div className="min-h-[140px] p-6 text-sm leading-relaxed text-slate-300">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="whitespace-pre-line"
        >
          {cs.tabs[tab].content}
        </motion.div>
      </div>
    </section>
  );
}

export function QuizView({ quiz, lessonId }: { quiz: Quiz; lessonId: string }) {
  const [responses, setResponses] = useState<Record<number, Response>>({});
  const [ynPointers, setYnPointers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const questions = quiz.questions;
  const totalPoints = questions.reduce((n, q) => n + questionPoints(q), 0);
  const earnedPoints = questions.reduce(
    (n, q, i) => n + (isResponseCorrect(q, responses[i]) ? questionPoints(q) : 0),
    0
  );
  const percent = Math.round((earnedPoints / totalPoints) * 100);
  const pass = percent >= 80;
  const answeredAll = questions.every((q, i) => hasResponse(q, responses[i]));

  function submit() {
    setSubmitted(true);
    recordQuiz(lessonId, earnedPoints, totalPoints);
  }

  function retry() {
    setResponses({});
    setYnPointers({});
    setSubmitted(false);
    document.getElementById("quiz")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const caseStudyFirst = quiz.caseStudy !== undefined;

  return (
    <section id="quiz" className="card scroll-mt-24 p-6 sm:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            ❓ {caseStudyFirst ? "Case study + knowledge check" : "Knowledge check"}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {totalPoints} points across {questions.length} items · pass at 80%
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
                  {earnedPoints}/{totalPoints} points
                </p>
                <p className="text-xs text-slate-500">
                  {pass ? "Ready to move on 🎉" : "Review the lesson and retake"}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-6">
        {quiz.caseStudy && <CaseStudyPanel cs={quiz.caseStudy} />}

        {questions.map((q, qi) => {
          const ynIdx = ynPointers[qi] ?? 0;
          return (
            <motion.fieldset
              key={qi}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-30px" }}
              transition={{ duration: 0.45, delay: Math.min(qi * 0.05, 0.35), ease: EASE }}
              className="rounded-2xl border border-white/10 bg-white/[0.02] p-5"
            >
              <p className="font-medium leading-relaxed text-slate-100">
                <span className="mr-2.5 inline-grid h-6 w-6 place-items-center rounded-md bg-emerald-400/10 text-xs font-bold text-emerald-400">
                  {qi + 1}
                </span>
                {q.question}
              </p>
              <QuestionView
                question={q}
                seed={`${lessonId}-${qi}`}
                response={responses[qi]}
                onChange={(r) => setResponses((s) => ({ ...s, [qi]: r }))}
                submitted={submitted}
                yesNoIndex={ynIdx}
                onYesNoNavigate={(dir) =>
                  setYnPointers((p) => ({
                    ...p,
                    [qi]: Math.min(Math.max(0, (p[qi] ?? 0) + dir), q.type === "yesno" ? q.statements.length - 1 : 0),
                  }))
                }
                onYesNoAnswer={(ans) =>
                  setResponses((s) => {
                    const arr = [...(Array.isArray(s[qi]) && s[qi]!.every((x) => typeof x === "string") ? (s[qi] as ("Yes" | "No")[]) : [])];
                    arr[ynIdx] = ans;
                    return { ...s, [qi]: arr };
                  })
                }
              />
            </motion.fieldset>
          );
        })}
      </div>

      <div className="mt-6">
        {!submitted ? (
          <button onClick={submit} disabled={!answeredAll} className="btn btn-primary px-6 py-3 disabled:cursor-not-allowed disabled:opacity-40">
            {answeredAll
              ? "Check answers"
              : `Answer everything (${questions.filter((q, i) => hasResponse(q, responses[i])).length}/${questions.length} items)`}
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
