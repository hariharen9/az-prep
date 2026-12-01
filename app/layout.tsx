import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AZ-104 Academy — Azure Administrator Certification Course",
  description:
    "A complete, free learning platform that takes you from absolute beginner to exam-ready for the Microsoft AZ-104 Azure Administrator certification.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0b0f19]/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2.5 font-semibold">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 text-sm text-white shadow-lg shadow-blue-900/40">
                AZ
              </span>
              <span className="text-slate-100">
                AZ-104 <span className="text-sky-400">Academy</span>
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                href="/"
                className="rounded-md px-3 py-1.5 text-slate-300 transition hover:bg-slate-800/70 hover:text-white"
              >
                Dashboard
              </Link>
              <Link
                href="/exam"
                className="rounded-md px-3 py-1.5 text-slate-300 transition hover:bg-slate-800/70 hover:text-white"
              >
                Exam Simulator
              </Link>
              <a
                href="https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/"
                target="_blank"
                rel="noreferrer"
                className="ml-2 rounded-md bg-sky-600 px-3 py-1.5 font-medium text-white transition hover:bg-sky-500"
              >
                Official exam page ↗
              </a>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-20 pt-8">{children}</main>
        <footer className="border-t border-slate-800/80 py-8 text-center text-sm text-slate-500">
          AZ-104 Academy · unofficial study aid · always verify facts against{" "}
          <a
            className="underline underline-offset-2 hover:text-sky-400"
            href="https://learn.microsoft.com"
            target="_blank"
            rel="noreferrer"
          >
            Microsoft Learn
          </a>
        </footer>
      </body>
    </html>
  );
}
