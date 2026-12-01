"use client";

import { useCallback, useEffect, useState } from "react";

export interface ProgressState {
  /** lessonId ("moduleId/lessonSlug") -> timestamp of completion */
  completed: Record<string, number>;
  /** lessonId -> best quiz result */
  quizScores: Record<string, { score: number; total: number }>;
  /** exam history */
  exams: { date: number; score: number; total: number; percent: number }[];
}

const KEY = "az104-academy-progress-v1";

const EMPTY: ProgressState = { completed: {}, quizScores: {}, exams: [] };

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    return {
      completed: parsed.completed ?? {},
      quizScores: parsed.quizScores ?? {},
      exams: parsed.exams ?? [],
    };
  } catch {
    return EMPTY;
  }
}

function save(state: ProgressState) {
  window.localStorage.setItem(KEY, JSON.stringify(state));
  window.dispatchEvent(new Event("az104-progress-changed"));
}

export function markComplete(lessonId: string) {
  const state = loadProgress();
  state.completed[lessonId] = Date.now();
  save(state);
}

export function markIncomplete(lessonId: string) {
  const state = loadProgress();
  delete state.completed[lessonId];
  save(state);
}

export function recordQuiz(lessonId: string, score: number, total: number) {
  const state = loadProgress();
  const prev = state.quizScores[lessonId];
  if (!prev || score / total > prev.score / prev.total) {
    state.quizScores[lessonId] = { score, total };
  }
  save(state);
}

export function recordExam(score: number, total: number) {
  const state = loadProgress();
  state.exams.unshift({
    date: Date.now(),
    score,
    total,
    percent: Math.round((score / total) * 100),
  });
  state.exams = state.exams.slice(0, 10);
  save(state);
}

export function resetProgress() {
  save(EMPTY);
}

/** Reactive progress state — re-renders whenever progress changes anywhere. */
export function useProgress(): ProgressState {
  const [state, setState] = useState<ProgressState>(EMPTY);

  const refresh = useCallback(() => setState(loadProgress()), []);

  useEffect(() => {
    refresh();
    window.addEventListener("az104-progress-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("az104-progress-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  return state;
}
