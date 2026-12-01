import Link from "next/link";
import { notFound } from "next/navigation";
import { getModules, getLesson } from "@/lib/content";
import { Markdown } from "@/components/Markdown";
import { LessonClient } from "@/components/LessonClient";

export function generateStaticParams() {
  const params: { module: string; lesson: string }[] = [];
  for (const m of getModules()) {
    for (const l of m.lessons) {
      params.push({ module: m.id, lesson: l.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string; lesson: string }>;
}) {
  const { module: moduleId, lesson: lessonSlug } = await params;
  const found = getLesson(moduleId, lessonSlug);
  return {
    title: found
      ? `${found.lesson.title} — AZ-104 Academy`
      : "Lesson not found — AZ-104 Academy",
    description: found?.lesson.description,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ module: string; lesson: string }>;
}) {
  const { module: moduleId, lesson: lessonSlug } = await params;
  const found = getLesson(moduleId, lessonSlug);
  if (!found) notFound();

  const { module, lesson, index } = found;
  const quiz = module.quizzes[lesson.slug] ?? null;
  const prev = module.lessons[index - 1] ?? null;
  const next = module.lessons[index + 1] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-sm">
        <Link
          href={`/learn/${module.id}`}
          className="text-slate-400 transition hover:text-sky-400"
        >
          ← {module.icon} {module.title}
        </Link>
        <span className="text-slate-500">
          Lesson {index + 1} of {module.lessons.length}
        </span>
      </div>

      <header>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="mt-1 text-slate-400">{lesson.description}</p>
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
          <span>⏱ {lesson.duration} min read</span>
          {lesson.examTopics.map((t) => (
            <span
              key={t}
              className="rounded-full border border-slate-700 px-2.5 py-0.5"
            >
              {t}
            </span>
          ))}
        </div>
      </header>

      {lesson.objectives.length > 0 && (
        <aside className="rounded-xl border border-sky-900/50 bg-sky-950/30 p-5">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-sky-400">
            🎯 Learning objectives
          </h2>
          <ul className="space-y-1 text-sm text-slate-300">
            {lesson.objectives.map((o, i) => (
              <li key={i}>
                <span className="mr-2 text-sky-500">▸</span>
                {o}
              </li>
            ))}
          </ul>
        </aside>
      )}

      <article className="markdown">
        <Markdown content={lesson.content} />
      </article>

      <LessonClient
        lessonId={`${module.id}/${lesson.slug}`}
        quiz={quiz}
        prevHref={prev ? `/learn/${module.id}/${prev.slug}` : null}
        nextHref={next ? `/learn/${module.id}/${next.slug}` : null}
        prevTitle={prev?.title ?? null}
        nextTitle={next?.title ?? null}
      />
    </div>
  );
}
