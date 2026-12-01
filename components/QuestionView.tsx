"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Question } from "@/lib/content";
import {
  hasResponse,
  shuffleSeeded,
  typeLabel,
  type Response,
} from "@/lib/quiz";

const EASE = [0.22, 1, 0.36, 1] as const;

export interface QuestionViewProps {
  question: Question;
  seed: string;
  response: Response;
  onChange: (r: Response) => void;
  /** practice mode: grade + explain after submit */
  submitted?: boolean;
  /** review mode: always reveal correct answers */
  reveal?: boolean;
  yesNoIndex?: number; // which yesno statement is active
  onYesNoNavigate?: (dir: -1 | 1) => void;
  onYesNoAnswer?: (answer: "Yes" | "No") => void;
}

const TYPE_BADGE: Record<string, string> = {
  mcq: "Single choice",
  multi: "Multiple select",
  order: "Drag to order",
  match: "Drag to match",
  yesno: "Yes / No — locked once answered",
};

export function TypeBadge({ type }: { type: Question["type"] }) {
  return (
    <span className="rounded-md border border-emerald-400/20 bg-emerald-400/[0.06] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/90">
      {TYPE_BADGE[type]}
    </span>
  );
}

export function QuestionView(props: QuestionViewProps) {
  const { question: q } = props;
  switch (q.type) {
    case "mcq":
      return <McqView {...props} q={q} />;
    case "multi":
      return <MultiView {...props} q={q} />;
    case "order":
      return <OrderView {...props} q={q} />;
    case "match":
      return <MatchView {...props} q={q} />;
    case "yesno":
      return <YesNoView {...props} q={q} />;
  }
}

type SubProps<QT extends Question> = Omit<QuestionViewProps, "question"> & {
  q: Extract<Question, { type: QT["type"] }>;
};

const feedback = (correct: boolean, picked: boolean, submitted?: boolean) => {
  if (submitted && correct) return "border-emerald-400/50 bg-emerald-400/[0.08]";
  if (submitted && picked) return "border-rose-400/50 bg-rose-400/[0.07]";
  if (submitted) return "border-white/5 opacity-50";
  if (picked) return "border-emerald-400/60 bg-emerald-400/[0.08]";
  return "border-white/10 bg-white/[0.02] hover:border-emerald-400/40 hover:bg-emerald-400/[0.05] cursor-pointer";
};

/* ---------------- single choice ---------------- */

function McqView({ q, response, onChange, submitted, reveal }: SubProps<Question> & { q: Extract<Question, { type: "mcq" }> }) {
  const show = submitted || reveal;
  return (
    <>
      <div className="mt-4 space-y-2">
        {q.options.map((opt, oi) => {
          const isPicked = response === oi;
          return (
            <motion.label
              key={oi}
              whileTap={!show ? { scale: 0.985 } : undefined}
              className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm transition-all duration-200 ${feedback(oi === q.answer, isPicked, show)}`}
            >
              <input
                type="radio"
                name={q.question}
                className="mt-0.5 accent-emerald-400"
                checked={isPicked}
                disabled={show}
                onChange={() => onChange(oi)}
              />
              <span className="text-slate-300">
                {show && oi === q.answer && <span className="mr-1.5 font-bold text-emerald-400">✓</span>}
                {show && isPicked && oi !== q.answer && <span className="mr-1.5 font-bold text-rose-400">✗</span>}
                {opt}
              </span>
            </motion.label>
          );
        })}
      </div>
      {show && <Explanation text={q.explanation} />}
    </>
  );
}

/* ---------------- multi select ---------------- */

function MultiView({ q, response, onChange, submitted, reveal }: SubProps<Question> & { q: Extract<Question, { type: "multi" }> }) {
  const sel = Array.isArray(response) ? (response as number[]) : [];
  const show = submitted || reveal;
  return (
    <>
      <div className="mt-4 space-y-2">
        {q.options.map((opt, oi) => {
          const isPicked = sel.includes(oi);
          const isCorrect = q.answers.includes(oi);
          return (
            <motion.label
              key={oi}
              whileTap={!show ? { scale: 0.985 } : undefined}
              className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm transition-all duration-200 ${feedback(isCorrect, isPicked, show)}`}
            >
              <input
                type="checkbox"
                className="mt-0.5 accent-emerald-400"
                checked={isPicked}
                disabled={show}
                onChange={() =>
                  onChange(
                    isPicked ? sel.filter((x) => x !== oi) : [...sel, oi]
                  )
                }
              />
              <span className="text-slate-300">
                {show && isCorrect && <span className="mr-1.5 font-bold text-emerald-400">✓</span>}
                {show && isPicked && !isCorrect && <span className="mr-1.5 font-bold text-rose-400">✗</span>}
                {opt}
              </span>
            </motion.label>
          );
        })}
      </div>
      {show && <Explanation text={q.explanation} />}
    </>
  );
}

/* ---------------- order (drag & drop) ---------------- */

function OrderView({ q, seed, response, onChange, submitted, reveal }: SubProps<Question> & { q: Extract<Question, { type: "order" }> }) {
  const initial = useMemo(
    () => shuffleSeeded(seed + q.question, q.steps),
    [seed, q]
  );
  const [order, setOrder] = useState<string[]>(initial);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const show = submitted || reveal;

  useEffect(() => {
    if (!show && (response === undefined || !Array.isArray(response))) {
      onChange(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  useEffect(() => {
    if (!show && Array.isArray(response) && response.length === q.steps.length) {
      setOrder(response as string[]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  function move(from: number, to: number) {
    if (from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setOrder(next);
    onChange(next);
  }

  return (
    <>
      <div className="mt-4 space-y-2">
        {order.map((step, i) => {
          const correct = step === q.steps[i];
          return (
            <div
              key={step}
              draggable={!show}
              onDragStart={() => setDragIdx(i)}
              onDragEnd={() => setDragIdx(null)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragIdx !== null && dragIdx !== i) move(dragIdx, i);
              }}
              onDrop={() => setDragIdx(null)}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition-all duration-200 ${
                show
                  ? correct
                    ? "border-emerald-400/50 bg-emerald-400/[0.08]"
                    : "border-rose-400/50 bg-rose-400/[0.07]"
                  : dragIdx === i
                  ? "border-emerald-400/70 bg-emerald-400/10 shadow-lg shadow-emerald-500/10"
                  : "border-white/10 bg-white/[0.02] hover:border-emerald-400/40 cursor-grab active:cursor-grabbing"
              }`}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[0.05] font-display text-xs font-bold text-slate-400">
                {i + 1}
              </span>
              <span className="flex-1 text-slate-300">{step}</span>
              {show && (
                <span className={`text-xs font-semibold ${correct ? "text-emerald-400" : "text-rose-400"}`}>
                  {correct ? "✓" : `→ ${q.steps.indexOf(step) + 1}`}
                </span>
              )}
              {!show && <span className="text-slate-600">⋮⋮</span>}
            </div>
          );
        })}
      </div>
      {show && <Explanation text={q.explanation} />}
    </>
  );
}

/* ---------------- match (drag & drop) ---------------- */

function MatchView({ q, response, onChange, submitted, reveal }: SubProps<Question> & { q: Extract<Question, { type: "match" }> }) {
  const mapping = (typeof response === "object" && response !== null && !Array.isArray(response)
    ? (response as Record<number, number>)
    : {}) as Record<number, number>;
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [dragRight, setDragRight] = useState<number | null>(null);
  const show = submitted || reveal;

  const rights = useMemo(
    () => q.pairs.map((p) => p.right),
    [q]
  );
  const usedRights = new Set(Object.values(mapping));

  function assign(left: number, right: number) {
    const next: Record<number, number> = { ...mapping };
    // remove any other left already holding this right
    for (const k of Object.keys(next)) {
      const ki = Number(k);
      if (next[ki] === right) delete next[ki];
    }
    next[left] = right;
    onChange(next);
    setSelectedSlot(null);
    setDragRight(null);
  }

  return (
    <>
      <div className="mt-4 grid gap-3">
        {q.pairs.map((pair, li) => {
          const assigned = mapping[li];
          const correct = assigned === li;
          return (
            <div
              key={li}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dragRight !== null && assign(li, dragRight)}
              onClick={() => !show && setSelectedSlot(selectedSlot === li ? null : li)}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition-all duration-200 ${
                show
                  ? correct
                    ? "border-emerald-400/50 bg-emerald-400/[0.08]"
                    : "border-rose-400/50 bg-rose-400/[0.07]"
                  : selectedSlot === li
                  ? "border-emerald-400/70 bg-emerald-400/10"
                  : "border-white/10 bg-white/[0.02] hover:border-emerald-400/40"
              }`}
            >
              <span className="flex-1 font-medium text-slate-200">{pair.left}</span>
              <span className="text-slate-600">→</span>
              <span
                className={`min-w-[45%] rounded-lg border px-3 py-2 text-right ${
                  assigned !== undefined
                    ? "border-white/15 bg-white/[0.05] text-slate-200"
                    : "border-dashed border-white/20 text-slate-600"
                } ${!show ? "cursor-pointer" : ""}`}
              >
                {show && assigned !== undefined && (
                  <span className={`mr-1.5 font-bold ${correct ? "text-emerald-400" : "text-rose-400"}`}>
                    {correct ? "✓" : "✗"}
                  </span>
                )}
                {assigned !== undefined ? rights[assigned] : "drop here"}
              </span>
            </div>
          );
        })}
      </div>

      {/* draggable answer pool */}
      {!show && (
        <div className="mt-3 flex flex-wrap gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-3">
          <span className="w-full text-[11px] uppercase tracking-wider text-slate-600">
            Drag a chip onto a row (or tap a row, then a chip):
          </span>
          {rights.map((right, ri) => {
            const used = usedRights.has(ri);
            return (
              <button
                key={ri}
                draggable={!used}
                onDragStart={() => setDragRight(ri)}
                onDragEnd={() => setDragRight(null)}
                onClick={() => selectedSlot !== null && !used && assign(selectedSlot, ri)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                  used
                    ? "border-white/5 bg-white/[0.02] text-slate-700 line-through"
                    : dragRight === ri
                    ? "border-emerald-400/70 bg-emerald-400/15 text-emerald-200"
                    : selectedSlot !== null
                    ? "border-emerald-400/40 bg-emerald-400/[0.08] text-emerald-200 cursor-pointer"
                    : "border-white/15 bg-white/[0.04] text-slate-300 cursor-grab hover:border-emerald-400/50 active:cursor-grabbing"
                }`}
              >
                {right}
              </button>
            );
          })}
        </div>
      )}
      {show && <Explanation text={q.explanation} />}
    </>
  );
}

/* ---------------- yes/no series ---------------- */

function YesNoView({ q, response, submitted, reveal, yesNoIndex = 0, onYesNoNavigate, onYesNoAnswer }: SubProps<Question> & { q: Extract<Question, { type: "yesno" }> }) {
  const answers = Array.isArray(response) ? (response as ("Yes" | "No")[]) : [];
  const show = submitted || reveal;
  const st = q.statements[yesNoIndex];
  const answered = answers[yesNoIndex] !== undefined;
  const isLast = yesNoIndex === q.statements.length - 1;

  return (
    <div className="mt-4">
      <div className="mb-3 flex items-center gap-2">
        {q.statements.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === yesNoIndex
                ? "w-6 bg-emerald-400"
                : answers[i] !== undefined
                ? "w-3 bg-emerald-400/50"
                : "w-3 bg-white/15"
            }`}
          />
        ))}
        <span className="ml-2 text-xs text-slate-500">
          Statement {yesNoIndex + 1} of {q.statements.length}
        </span>
      </div>

      <p className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3.5 text-sm leading-relaxed text-slate-200">
        {st.statement}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {(["Yes", "No"] as const).map((choice) => {
          const isAnswer = st.answer === choice;
          const isPicked = answers[yesNoIndex] === choice;
          return (
            <button
              key={choice}
              disabled={answered}
              onClick={() => onYesNoAnswer?.(choice)}
              className={`rounded-xl border px-4 py-3 font-display text-sm font-semibold transition-all duration-200 ${
                show && isAnswer
                  ? "border-emerald-400/50 bg-emerald-400/[0.1] text-emerald-300"
                  : show && isPicked
                  ? "border-rose-400/50 bg-rose-400/[0.08] text-rose-300"
                  : answered
                  ? "border-white/10 bg-white/[0.02] text-slate-500"
                  : "border-white/15 bg-white/[0.04] text-slate-200 hover:border-emerald-400/50 hover:bg-emerald-400/[0.08]"
              }`}
            >
              {choice}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {answered && (
          <motion.div
            key={yesNoIndex}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="mt-3 space-y-2"
          >
            <p
              className={`text-sm font-semibold ${
                answers[yesNoIndex] === st.answer ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {answers[yesNoIndex] === st.answer ? "✓ Correct" : "✗ Incorrect"}
              {show && (
                <span className="ml-2 font-normal text-slate-500">
                  Answer: {st.answer}
                </span>
              )}
            </p>
            {show && <Explanation text={st.explanation} />}
            {!show && (
              <p className="text-xs text-slate-600">
                ⚠ Locked — you cannot change this answer.
              </p>
            )}
            <div className="flex justify-between pt-1">
              <button
                disabled={yesNoIndex === 0}
                onClick={() => onYesNoNavigate?.(-1)}
                className="btn btn-ghost px-3 py-1.5 text-xs disabled:opacity-25"
              >
                ← Back
              </button>
              {!isLast ? (
                <button
                  disabled={!answered}
                  onClick={() => onYesNoNavigate?.(1)}
                  className="btn btn-primary px-3 py-1.5 text-xs disabled:opacity-25"
                >
                  Next statement →
                </button>
              ) : (
                !show && answered && (
                  <span className="self-center text-xs text-emerald-400/80">
                    Series complete ✓
                  </span>
                )
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {show && q.explanation && <Explanation text={q.explanation} />}
    </div>
  );
}

/* ---------------- shared ---------------- */

export function Explanation({ text }: { text: string }) {
  return (
    <motion.p
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      transition={{ duration: 0.4, ease: EASE }}
      className="mt-3 overflow-hidden rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] p-3.5 text-sm leading-relaxed text-slate-300"
    >
      <span className="font-semibold text-emerald-300">Why:</span> {text}
    </motion.p>
  );
}

export function QuestionHeader({
  index,
  question,
  answered,
  flagged,
  onFlag,
}: {
  index: number;
  question: Question;
  answered: boolean;
  flagged?: boolean;
  onFlag?: () => void;
}) {
  return (
    <div className="mb-1 flex flex-wrap items-center gap-2.5">
      <span className="inline-grid h-6 w-6 place-items-center rounded-md bg-emerald-400/10 text-xs font-bold text-emerald-400">
        {index}
      </span>
      <TypeBadge type={question.type} />
      {answered && (
        <span className="text-[11px] text-emerald-400/70">✓ answered</span>
      )}
      {onFlag && (
        <button
          onClick={onFlag}
          className={`ml-auto rounded-md border px-2 py-0.5 text-[11px] transition ${
            flagged
              ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
              : "border-white/10 text-slate-500 hover:text-slate-300"
          }`}
        >
          ⚑ {flagged ? "Flagged" : "Flag"}
        </button>
      )}
    </div>
  );
}

/** Utility export so parents can check readiness. */
export { hasResponse };
