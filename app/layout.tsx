import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AZ-104 Academy — Azure Administrator Certification Course",
  description:
    "A complete, free learning platform that takes you from absolute beginner to exam-ready for the Microsoft AZ-104 Azure Administrator certification.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="min-h-screen antialiased">
        <header className="fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-[#04060c]/70 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="group flex items-center gap-3">
              <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 font-display text-[13px] font-bold text-white shadow-lg shadow-emerald-500/30 transition-shadow duration-300 group-hover:shadow-emerald-400/50">
                AZ
                <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25" />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight text-slate-100">
                AZ-104 <span className="text-gradient">Academy</span>
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                href="/"
                className="nav-link rounded-lg px-3 py-2 text-slate-300 transition hover:text-white"
              >
                Dashboard
              </Link>
              <Link
                href="/exam"
                className="nav-link rounded-lg px-3 py-2 text-slate-300 transition hover:text-white"
              >
                Exam Simulator
              </Link>
              <Link
                href="/learn/foundations"
                className="btn btn-primary ml-2 px-4 py-2 text-[13px]"
              >
                Start learning
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6">
          {children}
        </main>
        <footer className="border-t border-white/5 py-10 text-center text-sm text-slate-500">
          <p>
            AZ-104 Academy · unofficial study aid · always verify facts against{" "}
            <a
              className="underline decoration-slate-600 underline-offset-4 transition hover:text-emerald-400 hover:decoration-emerald-400"
              href="https://learn.microsoft.com"
              target="_blank"
              rel="noreferrer"
            >
              Microsoft Learn
            </a>
          </p>
        </footer>
      </body>
    </html>
  );
}
