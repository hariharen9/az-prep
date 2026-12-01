import Link from "next/link";
import { notFound } from "next/navigation";
import { getModules, getLesson } from "@/lib/content";
import { Markdown } from "@/components/Markdown";
import { LessonClient } from "@/components/LessonClient";
import { ReadingProgress } from "@/components/ReadingProgress";
import { Reveal } from "@/components/Reveal";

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
    <div className="space-y-8">
      <ReadingProgress />

      <div className="flex items-center justify-between text-sm">
        <Link
          href={`/learn/${module.id}`}
          className="inline-flex items-center gap-1.5 text-slate-500 transition hover:text-emerald-400"
        >
          ← {module.icon} {module.title}
        </Link>
        <span className="text-xs tabular-nums text-slate-600">
          Lesson {index + 1} / {module.lessons.length}
        </span>
      </div>

      <Reveal y={14}>
        <header>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {lesson.title}
          </h1>
          <p className="mt-2 text-lg text-slate-400">{lesson.description}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
            <span className="rounded-md bg-white/[0.04] px-2.5 py-1">
              ⏱ {lesson.duration} min read
            </span>
            {lesson.examTopics.map((t) => (
              <span
                key={t}
                className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2.5 py-1 text-emerald-300/80"
              >
                {t}
              </span>
            ))}
          </div>
        </header>
      </Reveal>

      {lesson.objectives.length > 0 && (
        <Reveal y={14} delay={0.06}>
          <aside className="card relative overflow-hidden p-6">
            <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-emerald-500/10 blur-3xl" />
            <h2 className="relative mb-3 font-display text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">
              🎯 Learning objectives
            </h2>
            <ul className="relative space-y-1.5 text-sm text-slate-300">
              {lesson.objectives.map((o, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-0.5 text-emerald-500">▸</span>
                  {o}
                </li>
              ))}
            </ul>
          </aside>
        </Reveal>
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
