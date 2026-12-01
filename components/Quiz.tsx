"use client";

import { useState } from "react";
import type { Quiz } from "@/lib/content";
import { recordQuiz } from "@/lib/progress";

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

  function submit() {
    setSubmitted(true);
    recordQuiz(lessonId, score, questions.length);
  }

  function retry() {
    setSelected({});
    setSubmitted(false);
    window.scrollTo({ top: window.scrollY - 400, behavior: "smooth" });
  }

  return (
    <section
      id="quiz"
      className="scroll-mt-20 rounded-2xl border border-slate-800 bg-slate-900/40 p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">
          ❓ Knowledge check — {questions.length} questions
        </h2>
        {submitted && (
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              percent >= 80
                ? "bg-emerald-950/60 text-emerald-400"
                : "bg-amber-950/60 text-amber-400"
            }`}
          >
            {score}/{questions.length} · {percent}%
            {percent >= 80 ? " — ready!" : " — review the lesson"}
          </span>
        )}
      </div>

      <div className="space-y-5">
        {questions.map((q, qi) => (
          <fieldset
            key={qi}
            className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
          >
            <legend className="sr-only">Question {qi + 1}</legend>
            <p className="font-medium text-slate-100">
              <span className="mr-2 text-sky-500">Q{qi + 1}.</span>
              {q.question}
            </p>
            <div className="mt-3 space-y-2">
              {q.options.map((opt, oi) => {
                const isPicked = selected[qi] === oi;
                const isCorrect = q.answer === oi;
                let cls =
                  "border-slate-700 bg-slate-900/60 hover:border-sky-600 cursor-pointer";
                if (submitted && isCorrect)
                  cls = "border-emerald-600 bg-emerald-950/40";
                else if (submitted && isPicked)
                  cls = "border-rose-600 bg-rose-950/40";
                else if (submitted) cls = "border-slate-800 opacity-60";
                else if (isPicked) cls = "border-sky-500 bg-sky-950/40";
                return (
                  <label
                    key={oi}
                    className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${cls}`}
                  >
                    <input
                      type="radio"
                      name={`q-${qi}`}
                      className="mt-0.5 accent-sky-500"
                      checked={isPicked}
                      disabled={submitted}
                      onChange={() =>
                        setSelected((s) => ({ ...s, [qi]: oi }))
                      }
                    />
                    <span className="text-slate-200">
                      {submitted && isCorrect && (
                        <span className="mr-1.5 text-emerald-400">✓</span>
                      )}
                      {submitted && isPicked && !isCorrect && (
                        <span className="mr-1.5 text-rose-400">✗</span>
                      )}
                      {opt}
                    </span>
                  </label>
                );
              })}
            </div>
            {submitted && (
              <p className="mt-3 rounded-lg border border-sky-900/40 bg-sky-950/30 p-3 text-sm text-slate-300">
                <span className="font-semibold text-sky-400">Why:</span>{" "}
                {q.explanation}
              </p>
            )}
          </fieldset>
        ))}
      </div>

      <div className="mt-5 flex gap-3">
        {!submitted ? (
          <button
            onClick={submit}
            disabled={!answeredAll}
            className="rounded-lg bg-sky-600 px-5 py-2.5 font-medium text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {answeredAll
              ? "Check answers"
              : `Answer all questions (${
                  Object.keys(selected).length
                }/${questions.length})`}
          </button>
        ) : (
          <button
            onClick={retry}
            className="rounded-lg border border-slate-700 px-5 py-2.5 font-medium text-slate-200 transition hover:border-sky-600 hover:text-white"
          >
            ↻ Retake quiz
          </button>
        )}
      </div>
    </section>
  );
}
