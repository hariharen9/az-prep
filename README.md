# AZ-104 Academy 🎓

A complete, self-contained learning platform that takes you from **absolute beginner** to **exam-ready** for the [Microsoft AZ-104: Azure Administrator certification](https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/).

## Stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS v4**
- Content as markdown (`content/modules/**`) with YAML frontmatter, quizzes as JSON
- Progress tracking in `localStorage` — no backend, no accounts
- Fully static build (`next build` prerenders every lesson)

## Run it

```bash
npm install
npm run dev        # → http://localhost:3000
npm run build      # production build
npm start          # serve the production build
```

## Course structure (7 modules · 52 lessons · 300+ practice questions)

| # | Module | Exam weight |
|---|--------|-------------|
| 1 | ☁️ Azure Fundamentals for Absolute Beginners | Prerequisite |
| 2 | 🪪 Microsoft Entra ID: Users, Groups & Identity | 20–25% |
| 3 | 🏛️ Subscriptions, RBAC & Governance | 25–30% |
| 4 | 📦 Azure Storage | 15–20% |
| 5 | 🖥️ Compute: VMs, App Service & Containers | 20–25% |
| 6 | 🌐 Virtual Networking | ~25–30% |
| 7 | 📈 Monitoring, Backup & Disaster Recovery | 10–15% + exam prep |

## Features

- 📚 **Dashboard** with overall + per-module progress
- 📖 **Lesson viewer** with objectives, tables, real CLI/PowerShell commands, key takeaways, hands-on challenges
- ❓ **Interactive quizzes** with explanations and best-score tracking
- 🎓 **Exam simulator**: timed, randomized from all questions, flag-for-review, full answer review with links back to lessons
- 💾 Progress saved in your browser (`localStorage`)

## Adding content

Each module lives in `content/modules/<id>/`:

```
content/modules/<id>/
├── module.json                    # metadata (title, icon, exam weight…)
├── lessons/01-some-lesson.md     # frontmatter: title, order, duration, objectives, examTopics
└── quizzes/some-lesson.json      # { lessonSlug, questions: [{question, options, answer, explanation}] }
```

Drop in new files and they appear automatically — no code changes needed.

> ⚠️ This is an unofficial study aid. Exam objectives change — always verify against the official [AZ-104 study guide](https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/) before booking.
