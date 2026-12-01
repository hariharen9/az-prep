import Link from "next/link";
import { notFound } from "next/navigation";
import { getModules, getModule } from "@/lib/content";
import { LessonList } from "@/components/LessonList";
import { Reveal } from "@/components/Reveal";

export function generateStaticParams() {
  return getModules().map((m) => ({ module: m.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleId } = await params;
  const module = getModule(moduleId);
  return {
    title: module
      ? `${module.title} — AZ-104 Academy`
      : "Module not found — AZ-104 Academy",
  };
}

export default async function ModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleId } = await params;
  const module = getModule(moduleId);
  if (!module) notFound();

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-emerald-400"
      >
        <span className="transition-transform duration-300 hover:-translate-x-0.5">←</span> All
        modules
      </Link>

      <Reveal>
        <header className="card relative overflow-hidden p-8 sm:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-teal-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-5">
              <span className="animate-[float_7s_ease-in-out_infinite] grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/[0.02] text-4xl shadow-inner">
                {module.icon}
              </span>
              <div>
                <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400/80">
                  Module · {module.examWeight}
                </p>
                <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {module.title}
                </h1>
                <p className="mt-1 text-slate-400">{module.subtitle}</p>
              </div>
            </div>
            <p className="mt-6 max-w-3xl leading-relaxed text-slate-400">
              {module.description}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <span className="chip">{module.lessons.length} lessons</span>
              <span className="rounded-full border border-white/10 px-3 py-1.5 text-slate-400">
                {module.questionCount} practice questions
              </span>
            </div>
            {module.topics.length > 0 && (
              <p className="mt-5 text-sm text-slate-500">
                <span className="text-slate-600">Covers:</span>{" "}
                <span className="text-slate-400">{module.topics.join(" · ")}</span>
              </p>
            )}
          </div>
        </header>
      </Reveal>

      <section>
        <h2 className="mb-4 font-display text-lg font-semibold text-white">
          Lessons
        </h2>
        <LessonList
          moduleId={module.id}
          lessons={module.lessons.map((l) => ({
            slug: l.slug,
            title: l.title,
            description: l.description,
            duration: l.duration,
            order: l.order,
            quizCount: module.quizzes[l.slug]?.questions.length ?? 0,
          }))}
        />
      </section>
    </div>
  );
}
