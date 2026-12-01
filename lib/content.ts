import fs from "fs";
import path from "path";
import matter from "gray-matter";

export const CONTENT_DIR = path.join(process.cwd(), "content", "modules");

export interface Lesson {
  slug: string;
  moduleId: string;
  title: string;
  description: string;
  order: number;
  duration: number;
  objectives: string[];
  examTopics: string[];
  content: string;
}

/* ---------------- question types ---------------- */

export interface McqQuestion {
  type: "mcq";
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface MultiQuestion {
  type: "multi";
  question: string;
  options: string[];
  answers: number[];
  explanation: string;
}

export interface OrderQuestion {
  type: "order";
  question: string;
  /** steps listed in the CORRECT order; the UI shuffles them */
  steps: string[];
  explanation: string;
}

export interface MatchQuestion {
  type: "match";
  question: string;
  pairs: { left: string; right: string }[];
  explanation: string;
}

export interface YesNoStatement {
  statement: string;
  answer: "Yes" | "No";
  explanation: string;
}

export interface YesNoQuestion {
  type: "yesno";
  question: string;
  statements: YesNoStatement[];
  explanation?: string;
}

export type Question =
  | McqQuestion
  | MultiQuestion
  | OrderQuestion
  | MatchQuestion
  | YesNoQuestion;

export function normalizeQuestion(raw: unknown): Question | null {
  const q = raw as Record<string, unknown>;
  if (!q || typeof q.question !== "string") return null;
  switch (q.type) {
    case "multi":
      if (!Array.isArray(q.options) || !Array.isArray(q.answers)) return null;
      return q as unknown as MultiQuestion;
    case "order":
      if (!Array.isArray(q.steps)) return null;
      return q as unknown as OrderQuestion;
    case "match":
      if (!Array.isArray(q.pairs)) return null;
      return q as unknown as MatchQuestion;
    case "yesno":
      if (!Array.isArray(q.statements)) return null;
      return q as unknown as YesNoQuestion;
    default:
      if (!Array.isArray(q.options) || typeof q.answer !== "number") return null;
      return { ...(q as unknown as McqQuestion), type: "mcq" };
  }
}

/** True when a question type is self-contained enough for the exam pool. */
export function isExamEligible(q: Question): boolean {
  return q.type !== "yesno";
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Quiz {
  lessonSlug: string;
  questions: Question[];
  /** optional attached case study rendered with tabs before its questions */
  caseStudy?: {
    title: string;
    scenario: string;
    tabs: { name: string; content: string }[];
  };
}

export interface ModuleData {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  order: number;
  icon: string;
  examWeight: string;
  topics: string[];
  lessons: Lesson[];
  quizzes: Record<string, Quiz>;
  questionCount: number;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getModuleIds(): string[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

export function getModule(moduleId: string): ModuleData | null {
  const dir = path.join(CONTENT_DIR, moduleId);
  if (!fs.existsSync(dir)) return null;

  const moduleJsonPath = path.join(dir, "module.json");
  const meta = fs.existsSync(moduleJsonPath)
    ? safeJsonParse<Partial<ModuleData>>(
        fs.readFileSync(moduleJsonPath, "utf-8"),
        {}
      )
    : {};

  const lessonsDir = path.join(dir, "lessons");
  const lessons: Lesson[] = fs.existsSync(lessonsDir)
    ? fs
        .readdirSync(lessonsDir)
        .filter((f) => f.endsWith(".md"))
        .map((file) => {
          const raw = fs.readFileSync(path.join(lessonsDir, file), "utf-8");
          const { data, content } = matter(raw);
          const slug = file.replace(/^\d+-/, "").replace(/\.md$/, "");
          return {
            slug,
            moduleId,
            title: String(data.title ?? slug),
            description: String(data.description ?? ""),
            order: Number(data.order ?? 0),
            duration: Number(data.duration ?? 15),
            objectives: Array.isArray(data.objectives)
              ? data.objectives.map(String)
              : [],
            examTopics: Array.isArray(data.examTopics)
              ? data.examTopics.map(String)
              : [],
            content,
          } satisfies Lesson;
        })
        .sort((a, b) => a.order - b.order)
    : [];

  const quizzesDir = path.join(dir, "quizzes");
  const quizzes: Record<string, Quiz> = {};
  let questionCount = 0;
  if (fs.existsSync(quizzesDir)) {
    for (const file of fs.readdirSync(quizzesDir)) {
      if (!file.endsWith(".json")) continue;
      const slug = file.replace(/\.json$/, "");
      const raw = safeJsonParse<Record<string, unknown>>(
        fs.readFileSync(path.join(quizzesDir, file), "utf-8"),
        {}
      );
      const questions = Array.isArray(raw.questions)
        ? (raw.questions
            .map(normalizeQuestion)
            .filter((q): q is Question => q !== null))
        : [];
      if (questions.length === 0) continue;
      const quiz: Quiz = { lessonSlug: slug, questions };
      const cs = raw.caseStudy as Quiz["caseStudy"] | undefined;
      if (cs && Array.isArray(cs.tabs) && cs.title) {
        quiz.caseStudy = cs;
      }
      quizzes[slug] = quiz;
      questionCount += questions.length;
    }
  }

  return {
    id: meta.id ?? moduleId,
    title: meta.title ?? moduleId,
    subtitle: meta.subtitle ?? "",
    description: meta.description ?? "",
    order: meta.order ?? 99,
    icon: meta.icon ?? "📘",
    examWeight: meta.examWeight ?? "",
    topics: meta.topics ?? [],
    lessons,
    quizzes,
    questionCount,
  };
}

export function getModules(): ModuleData[] {
  return getModuleIds()
    .map((id) => getModule(id))
    .filter((m): m is ModuleData => m !== null)
    .sort((a, b) => a.order - b.order);
}

export function getLesson(
  moduleId: string,
  lessonSlug: string
): { module: ModuleData; lesson: Lesson; index: number } | null {
  const module = getModule(moduleId);
  if (!module) return null;
  const index = module.lessons.findIndex((l) => l.slug === lessonSlug);
  if (index === -1) return null;
  return { module, lesson: module.lessons[index], index };
}

/** Flat list of every exam-eligible question — used by the exam simulator. */
export interface ExamQuestion {
  key: string;
  q: Question;
  moduleId: string;
  lessonSlug: string;
  lessonTitle: string;
}

export function getAllQuestions(): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  for (const module of getModules()) {
    for (const lesson of module.lessons) {
      const quiz = module.quizzes[lesson.slug];
      if (!quiz) continue;
      for (const q of quiz.questions) {
        if (!isExamEligible(q)) continue;
        out.push({
          key: `${module.id}/${lesson.slug}/${q.type}/${q.question.slice(0, 40)}`,
          q,
          moduleId: module.id,
          lessonSlug: lesson.slug,
          lessonTitle: lesson.title,
        });
      }
    }
    // case studies are self-contained exam items too
    for (const [slug, quiz] of Object.entries(module.quizzes)) {
      if (!quiz.caseStudy) continue;
      for (const q of quiz.questions) {
        if (!isExamEligible(q)) continue;
        out.push({
          key: `${module.id}/${slug}/${q.type}/${q.question.slice(0, 40)}`,
          q,
          moduleId: module.id,
          lessonSlug: slug,
          lessonTitle: quiz.caseStudy.title,
        });
      }
    }
  }
  return out;
}
