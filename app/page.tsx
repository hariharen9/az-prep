import Link from "next/link";
import { getModules } from "@/lib/content";
import { ProgressRing, ModuleProgressCard } from "@/components/Progress";

export default function Dashboard() {
  const modules = getModules();
  const totalLessons = modules.reduce((n, m) => n + m.lessons.length, 0);
  const totalQuestions = modules.reduce((n, m) => n + m.questionCount, 0);
  const totalMinutes = modules.reduce(
    (n, m) => n + m.lessons.reduce((s, l) => s + l.duration, 0),
    0
  );

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0e2038] via-[#0b1526] to-[#0b0f19] p-8 sm:p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(600px 300px at 85% 10%, rgba(0,120,212,0.25), transparent)",
          }}
        />
        <div className="relative">
          <p className="mb-3 inline-block rounded-full border border-sky-800/60 bg-sky-950/50 px-3 py-1 text-xs font-medium text-sky-300">
            Microsoft Azure Administrator · AZ-104
          </p>
          <h1 className="max-w-2xl text-3xl font-bold text-white sm:text-4xl">
            From absolute beginner to{" "}
            <span className="bg-gradient-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent">
              exam-ready Azure Administrator
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            A complete, self-paced course: {totalLessons} lessons,{" "}
            {totalQuestions} practice questions, and an exam simulator. No
            prerequisites — start with &ldquo;What is cloud computing?&rdquo;
            and finish ready for the real exam.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {modules[0] && (
              <Link
                href={`/learn/${modules[0].id}/${modules[0].lessons[0]?.slug ?? ""}`}
                className="rounded-lg bg-sky-600 px-5 py-2.5 font-medium text-white shadow-lg shadow-sky-900/40 transition hover:bg-sky-500"
              >
                Start Lesson 1 →
              </Link>
            )}
            <Link
              href="/exam"
              className="rounded-lg border border-slate-700 bg-slate-900/60 px-5 py-2.5 font-medium text-slate-200 transition hover:border-sky-600 hover:text-white"
            >
              Practice exam simulator
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-sm text-slate-400">
            <span>
              📚 <strong className="text-white">{modules.length}</strong> modules
            </span>
            <span>
              📖 <strong className="text-white">{totalLessons}</strong> lessons
            </span>
            <span>
              ❓ <strong className="text-white">{totalQuestions}</strong>{" "}
              questions
            </span>
            <span>
              ⏱️ ~<strong className="text-white">{Math.round(totalMinutes / 60)}</strong>{" "}
              hours of material
            </span>
          </div>
        </div>
      </section>

      {/* Overall progress */}
      <ProgressRing modules={modules} />

      {/* Modules */}
      <section>
        <h2 className="mb-4 text-xl font-semibold text-white">
          Your learning path
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {modules.map((m) => (
            <ModuleProgressCard key={m.id} module={m} />
          ))}
        </div>
      </section>

      {/* How to use */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <h2 className="mb-3 text-lg font-semibold text-white">
          How to use this course
        </h2>
        <ol className="space-y-2 text-sm text-slate-300">
          <li>
            <strong className="text-sky-400">1.</strong> Work through modules in
            order — each builds on the previous one.
          </li>
          <li>
            <strong className="text-sky-400">2.</strong> Do the{" "}
            <em>Hands-on challenge</em> at the end of every lesson in your free
            Azure account. Hands-on practice is what makes the exam easy.
          </li>
          <li>
            <strong className="text-sky-400">3.</strong> Take each lesson quiz;
            if you score below 80%, reread the lesson.
          </li>
          <li>
            <strong className="text-sky-400">4.</strong> When every module is
            green, use the <Link className="text-sky-400 underline" href="/exam">exam simulator</Link>{" "}
            until you consistently score above 80% — that mirrors the real 700/1000
            pass mark.
          </li>
        </ol>
        <p className="mt-4 text-xs text-slate-500">
          Your progress is saved in this browser. The exam blueprint changes —
          cross-check the official{" "}
          <a
            className="underline hover:text-sky-400"
            href="https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/"
            target="_blank"
            rel="noreferrer"
          >
            AZ-104 study guide
          </a>{" "}
          before booking.
        </p>
      </section>
    </div>
  );
}
