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

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Quiz {
  lessonSlug: string;
  questions: QuizQuestion[];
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
      const quiz = safeJsonParse<Quiz>(
        fs.readFileSync(path.join(quizzesDir, file), "utf-8"),
        { lessonSlug: slug, questions: [] }
      );
      if (quiz.questions.length > 0) {
        quizzes[slug] = quiz;
        questionCount += quiz.questions.length;
      }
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

/** Flat list of every question across all modules — used by the exam simulator. */
export interface ExamQuestion extends QuizQuestion {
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
        out.push({
          ...q,
          moduleId: module.id,
          lessonSlug: lesson.slug,
          lessonTitle: lesson.title,
        });
      }
    }
  }
  return out;
}
