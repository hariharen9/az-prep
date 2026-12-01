import type { Question } from "@/lib/content";

/** The user's answer to a question, shaped by question type. */
export type Response =
  | number // mcq: selected option index
  | number[] // multi: selected indices (order irrelevant)
  | string[] // order: current step order
  | Record<number, number> // match: left index -> right index
  | ("Yes" | "No")[] // yesno: per-statement answers
  | undefined;

/** Deterministic shuffle (stable across re-renders for a given key). */
export function shuffleSeeded<T>(seed: string, arr: T[]): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rand = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function hasResponse(q: Question, r: Response): boolean {
  if (r === undefined || r === null) return false;
  switch (q.type) {
    case "mcq":
      return typeof r === "number" && r >= 0;
    case "multi":
      return Array.isArray(r) && r.length > 0 && typeof r[0] === "number";
    case "order":
      return Array.isArray(r) && r.length === q.steps.length;
    case "match":
      return (
        typeof r === "object" &&
        !Array.isArray(r) &&
        q.pairs.every((_, i) => (r as Record<number, number>)[i] !== undefined)
      );
    case "yesno":
      return Array.isArray(r) && r.every((s) => s === "Yes" || s === "No");
  }
}

export function isResponseCorrect(q: Question, r: Response): boolean {
  if (!hasResponse(q, r)) return false;
  switch (q.type) {
    case "mcq":
      return r === q.answer;
    case "multi": {
      const sel = [...(r as number[])].sort();
      const ans = [...q.answers].sort();
      return sel.length === ans.length && sel.every((v, i) => v === ans[i]);
    }
    case "order":
      return (r as string[]).every((s, i) => s === q.steps[i]);
    case "match":
      return q.pairs.every(
        (_, i) => (r as Record<number, number>)[i] === i
      );
    case "yesno":
      return q.statements.every((st, i) => (r as ("Yes" | "No")[])[i] === st.answer);
  }
}

/** Human label for the question type badge. */
export function typeLabel(q: Question): string {
  switch (q.type) {
    case "mcq":
      return "Single choice";
    case "multi":
      return "Multiple select";
    case "order":
      return "Drag & drop — ordering";
    case "match":
      return "Drag & drop — matching";
    case "yesno":
      return "Yes/No series";
  }
}

export function questionPoints(q: Question): number {
  return q.type === "yesno" ? q.statements.length : 1;
}

/** Initial (empty) response for a question. */
export function emptyResponse(q: Question): Response {
  switch (q.type) {
    case "mcq":
      return undefined;
    case "multi":
      return [];
    case "order":
      return undefined; // will be seeded shuffle
    case "match":
      return {};
    case "yesno":
      return [];
  }
}
