# 🧞 EduGenie AI

[![CI](https://github.com/SATYA-ROY-67/EduGenie-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/SATYA-ROY-67/EduGenie-AI/actions/workflows/ci.yml)

**An AI study companion that explains any topic in the student's own language.** Built for Indian college students who think in Hinglish but study from English textbooks.

### [▶ Try the demo, no login](https://edugenie-ai-delta.vercel.app/demo) · [Open the app](https://edugenie-ai-delta.vercel.app)

![Trying EduGenie: asking a question in Hinglish, then taking a quiz](docs/demo.gif)

<sub>Recorded on a local build with a saved sample answer.</sub>

## What it does

- **Answers in the student's language.** It detects Hinglish, English and 14 other scripts, including Hindi, Tamil, Bengali and Urdu, and replies in the same one.
- **Five chat modes:** explain, notes, quiz, study plan, and a Writing Coach that teaches students to write in their own words instead of writing it for them.
- **Daily Quiz:** 10 questions with explanations, graded on the server, with a daily streak.
- **Study Plan:** a day-by-day plan up to the exam date, with tasks to tick off.
- **A real-time 3D mascot** in Three.js that follows the pointer. Low-memory phones and people who prefer reduced motion get a picture instead.
- **Website, installable PWA, and Android/iOS projects** from one codebase (Capacitor).

| Chat | Daily Quiz |
|---|---|
| ![Chat with a Hinglish answer about recursion](docs/chat.jpg) | ![Daily Quiz page with streak and scores](docs/quiz.jpg) |
| **Study Plan** | **Home** |
| ![Study Plan page](docs/plan.jpg) | ![Home page with the 3D genie](docs/auth.jpg) |

<sub>Screens use sample data.</sub>

## How it works

```mermaid
flowchart LR
  subgraph Browser["React app (web, PWA, Capacitor)"]
    UI[Chat, Quiz, Plan]
    Demo["/demo, no login"]
  end
  subgraph Supabase
    Auth[Auth]
    Chat[chat]
    Tools[study-tools]
    DemoFn[demo-chat]
    DB[("Postgres + row level security")]
  end
  AI["Groq, or OpenRouter"]

  UI -->|log in| Auth
  UI -->|user token| Chat
  UI -->|user token| Tools
  UI -->|own rows only| DB
  Demo --> DemoFn
  Chat & Tools & DemoFn -->|check limits| DB
  Chat & Tools & DemoFn --> AI
  AI -.->|streamed answer| UI
```

| Layer | Tech |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Three.js |
| Backend | Supabase Edge Functions (Deno), Postgres, Supabase Auth |
| AI | Groq `gpt-oss-120b` for chat, `gpt-oss-20b` for quizzes, plans and the demo. OpenRouter when no Groq key is set |
| Tests | Vitest, Testing Library, PGlite (in-memory Postgres), GitHub Actions |

## Problems worth a look

**Limits that hold when requests arrive together.** Reading a counter and then writing it lets two fast requests both pass. One conditional `UPDATE` checks and counts in a single step, and the message is given back if the AI provider returns an error. → [`consume_message_credit`](supabase/migrations/20261202000000_auth_daily_limits.sql)

**Quiz scores that can't be faked.** The answer key is in a table that browsers have no permission to read. Postgres grades the quiz once and returns the answers only after it is submitted. → [`submit_quiz`](supabase/migrations/20261202010000_daily_quiz_study_plan.sql)

**A public demo on a free AI quota.** Without accounts there is nobody to charge, so there are two caps: one per visitor and one for everyone. Visitors are counted by a keyed hash that changes daily, so no IP address is saved in the database. If live AI is unavailable, the sample questions show a saved answer and say so. → [`demo-chat`](supabase/functions/demo-chat/index.ts)

**Small models drifting back to English.** The prompt alone was not reliable, so the server detects the language of the latest message and names it in the instructions. → [`language.ts`](supabase/functions/chat/language.ts)

**Streams that break in the middle of a character.** A network chunk can end inside a Hindi letter or a JSON string. The parser reads only complete lines, and a test splits the same answer at every byte. → [`chatApi.ts`](src/lib/chatApi.ts)

## Run it locally

You need Node 22 and a free [Supabase](https://supabase.com) project.

```bash
npm install
cp .env.example .env    # add your Supabase URL and publishable key
npm run dev             # http://localhost:8080
```

For the backend, install the [Supabase CLI](https://supabase.com/docs/guides/cli) and get a free [Groq API key](https://console.groq.com/keys):

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase secrets set GROQ_API_KEY=your-key
supabase functions deploy
```

Then in Supabase → Authentication → URL Configuration, add `http://localhost:8080` to the redirect URLs. Google login is optional.

```bash
npm test            # includes the real SQL migrations, run in PGlite
npm run lint
npm run typecheck
npm run build
```

The full launch guide, including the app stores and every setting, is in [LAUNCH.md](LAUNCH.md) (Hinglish).

## Project layout

```
src/pages/              one file per page
src/components/         chat, study, auth and UI components
src/three/              the 3D genie and its lighting
src/lib/                API clients, streaming parser, demo content
supabase/functions/     chat, study-tools, demo-chat, delete-account
supabase/migrations/    tables, row level security, limits, grading
```

## Next

- Ask questions about your own PDF notes, with page numbers in the answer
- Chat history saved to the account (today it stays in the browser)

## License

[MIT](LICENSE)
