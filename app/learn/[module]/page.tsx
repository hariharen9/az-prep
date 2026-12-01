import Link from "next/link";
import { notFound } from "next/navigation";
import { getModules, getModule } from "@/lib/content";
import { LessonList } from "@/components/LessonList";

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
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-block text-sm text-slate-400 transition hover:text-sky-400"
      >
        ← All modules
      </Link>

      <header className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0e2038] to-[#0b0f19] p-8">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-800/80 text-3xl">
            {module.icon}
          </span>
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              {module.title}
            </h1>
            <p className="text-slate-400">{module.subtitle}</p>
          </div>
        </div>
        <p className="mt-4 max-w-3xl text-slate-300">{module.description}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-sky-800/60 bg-sky-950/50 px-3 py-1 text-sky-300">
            {module.examWeight}
          </span>
          <span className="rounded-full border border-slate-700 px-3 py-1 text-slate-400">
            {module.lessons.length} lessons
          </span>
          <span className="rounded-full border border-slate-700 px-3 py-1 text-slate-400">
            {module.questionCount} practice questions
          </span>
        </div>
        {module.topics.length > 0 && (
          <p className="mt-4 text-sm text-slate-400">
            <span className="text-slate-500">Covers:</span>{" "}
            {module.topics.join(" · ")}
          </p>
        )}
      </header>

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
    </div>
  );
}
