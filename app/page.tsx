import Link from "next/link";
import { getModules } from "@/lib/content";
import { OverallProgress, ModuleProgressCard } from "@/components/Progress";
import { Counter, Float, Reveal, Stagger, StaggerItem } from "@/components/Reveal";

export default function Dashboard() {
  const modules = getModules();
  const totalLessons = modules.reduce((n, m) => n + m.lessons.length, 0);
  const totalQuestions = modules.reduce((n, m) => n + m.questionCount, 0);
  const totalMinutes = modules.reduce(
    (n, m) => n + m.lessons.reduce((s, l) => s + l.duration, 0),
    0
  );

  const stats = [
    { value: modules.length, suffix: "", label: "modules" },
    { value: totalLessons, suffix: "", label: "in-depth lessons" },
    { value: totalQuestions, suffix: "+", label: "practice questions" },
    { value: Math.round(totalMinutes / 60), suffix: "h", label: "of material" },
  ];

  return (
    <div className="space-y-16">
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#08170f] via-[#06110c] to-[#050806] px-6 py-16 sm:px-12 sm:py-20">
        {/* aurora blobs */}
        <div className="pointer-events-none absolute -top-32 right-[-10%] h-[420px] w-[520px] rounded-full bg-emerald-500/25 blur-[110px] animate-[aurora-a_22s_ease-in-out_infinite_alternate]" />
        <div className="pointer-events-none absolute -bottom-40 left-[-8%] h-[380px] w-[480px] rounded-full bg-teal-500/20 blur-[120px] animate-[aurora-b_26s_ease-in-out_infinite_alternate]" />
        <div className="grid-bg pointer-events-none absolute inset-0" />

        <div className="relative">
          <Reveal>
            <span className="chip animate-[float_7s_ease-in-out_infinite]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Microsoft Azure Administrator · AZ-104
            </span>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 className="mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl">
              From absolute beginner to{" "}
              <span className="text-gradient">
                exam-ready
              </span>
              <br />
              Azure Administrator.
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
              A complete, self-paced course with real command lines, exam traps
              and hands-on labs. No prerequisites — start with{" "}
              <em className="text-slate-300 not-italic">“What is cloud computing?”</em>{" "}
              and finish ready to pass.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              {modules[0] && (
                <Link
                  href={`/learn/${modules[0].id}/${modules[0].lessons[0]?.slug ?? ""}`}
                  className="btn btn-primary px-6 py-3 text-[15px]"
                >
                  Start Lesson 1
                  <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                </Link>
              )}
              <Link
                href="/exam"
                className="btn btn-ghost px-6 py-3 text-[15px]"
              >
                🎓 Exam simulator
              </Link>
            </div>
          </Reveal>

          <Stagger className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {stats.map((s) => (
              <StaggerItem key={s.label}>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm transition-colors duration-300 hover:border-emerald-400/30 hover:bg-emerald-400/[0.05]">
                  <p className="font-display text-3xl font-bold text-white">
                    <Counter value={s.value} suffix={s.suffix} className="text-gradient" />
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{s.label}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ---------------- Overall progress ---------------- */}
      <Reveal>
        <OverallProgress modules={modules} />
      </Reveal>

      {/* ---------------- Modules ---------------- */}
      <section>
        <Reveal>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                Your learning path
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Seven modules, in order — each builds on the last.
              </p>
            </div>
            <span className="hidden text-sm text-slate-600 sm:block">01 → 07</span>
          </div>
        </Reveal>
        <Stagger className="grid gap-5 sm:grid-cols-2">
          {modules.map((m, i) => (
            <StaggerItem key={m.id}>
              <ModuleProgressCard module={m} index={i} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ---------------- How to use ---------------- */}
      <Reveal>
        <section className="card overflow-hidden p-8">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
          <h2 className="relative font-display text-xl font-semibold text-white">
            How to use this course
          </h2>
          <ol className="relative mt-5 space-y-4">
            {[
              ["Work through modules in order", "each module builds directly on the previous one."],
              ["Do the Hands-on challenge", "at the end of every lesson in your free Azure account — hands-on practice is what makes the exam easy."],
              ["Take each lesson quiz", "and if you score below 80%, reread the lesson before moving on."],
              ["Use the exam simulator", "until you consistently score above 80% — that mirrors the real 700/1000 pass mark."],
            ].map(([bold, rest], i) => (
              <li key={i} className="flex gap-4 text-sm text-slate-400">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-emerald-400/30 bg-emerald-400/10 font-display text-xs font-bold text-emerald-300">
                  {i + 1}
                </span>
                <p className="pt-1">
                  <strong className="font-semibold text-slate-200">{bold}</strong>{" "}
                  — {rest}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-6 border-t border-white/5 pt-4 text-xs text-slate-600">
            Your progress is saved in this browser. The exam blueprint changes —
            cross-check the official{" "}
            <a
              className="underline decoration-slate-600 underline-offset-2 transition hover:text-emerald-400"
              href="https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/"
              target="_blank"
              rel="noreferrer"
            >
              AZ-104 study guide
            </a>{" "}
            before booking.
          </p>
        </section>
      </Reveal>
    </div>
  );
}
