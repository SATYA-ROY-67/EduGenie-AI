# 🧞 EduGenie AI – Your Personal AI Study Companion

A modern, ChatGPT-style **AI study companion for students**. Built with React + TypeScript + Tailwind + Supabase Edge Functions.

EduGenie AI explains concepts in **simple Hinglish**, generates **structured notes**, creates **MCQ quizzes**, and builds **personalized study plans** — all from one beautiful interface.

![EduGenie AI banner](https://placehold.co/1200x400/6d4cf2/ffffff/png?text=EduGenie+AI)

---

## ✨ Features

- 💬 **Multi-mode AI** — Chat, Notes, Quiz, and Study Plan modes
- ⚡ **Real-time streaming** — Token-by-token typing effect
- 📂 **Chat history** — Stored locally, switch between conversations instantly
- 🔐 **Login + daily free limit** — Email or Google login, 20 free messages/day enforced on the server
- 🎨 **Premium UI** — Gradient + glassmorphism design, fully responsive
- 🧠 **Hinglish-first** — Friendly tutor personality with examples & analogies
- 🛡️ **Graceful errors** — Rate limit, credit, and network fallbacks
- 🎛️ **Tunable model** — Temperature & Top-p presets (Precise / Balanced / Creative)
- 📱 **Responsive** — Works beautifully on mobile and desktop

---

## 🧱 Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| UI | shadcn/ui, Framer Motion, lucide-react |
| Backend | Supabase Edge Functions (Deno) |
| AI | OpenRouter (`meta-llama/llama-3-8b-instruct`) — with Lovable AI fallback |

---

## 📁 Project Structure

```
edugenie-ai/
├── src/
│   ├── components/        # UI components (ChatMessage, ModeSelector, Sidebar…)
│   ├── hooks/             # useChatHistory (localStorage-backed)
│   ├── lib/               # chatApi.ts (streaming), modes.ts (mode config)
│   ├── pages/             # Index.tsx — main app
│   └── integrations/      # Supabase client (auto-generated)
├── supabase/
│   └── functions/chat/    # Streaming AI edge function
├── index.html
└── package.json
```

---

## 🚀 Launch / Deploy

Website, Play Store and App Store launch steps (Hinglish): see **[LAUNCH.md](./LAUNCH.md)**.

## 🚀 Getting Started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-supabase-anon-key"
VITE_SUPABASE_PROJECT_ID="your-project-id"
```

### 3. Configure backend secrets

In your Supabase project (or Lovable Cloud → Backend → Secrets), set **one** of:

```env
# Recommended: free / cheap, uses Llama 3 8B
OPENROUTER_API_KEY="sk-or-v1-..."


```

> Get an OpenRouter key at [openrouter.ai/keys](https://openrouter.ai/keys).
> The edge function automatically prefers OpenRouter when its key is set.

### 3b. Set up login and daily limits

Students must log in to chat. Each free account gets **20 messages per day** (resets at midnight IST); a `pro` plan (500/day) is ready for the upcoming paid plan.

1. **Apply the database migration** in `supabase/migrations/` — either `supabase db push`, or paste the SQL file into Supabase Dashboard → SQL Editor and run it. It is safe to run more than once.
2. **Redeploy the `chat` edge function** (`supabase functions deploy chat`). It uses the built-in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets, so nothing new to add.
3. **Auth settings** (Dashboard → Authentication):
   - URL Configuration: set *Site URL* to your app URL and add it (plus `http://localhost:8080`) to *Redirect URLs*.
   - Providers → Google (optional): add your Google OAuth client ID and secret.
   - Email confirmation is on by default; students will get a confirmation email after sign up.

To change limits, edit the `plans` table (`daily_message_limit`). To make a user Pro, set `profiles.plan = 'pro'` (and optionally `plan_expires_at`).

### 4. Run dev server

```bash
npm run dev
```

Open [http://localhost:8080](http://localhost:8080).

### 5. Build for production

```bash
npm run build
npm run preview
```

---

## 🧠 Modes Explained

| Mode | Icon | What it does |
|------|------|--------------|
| **Chat** | 💬 | Concept explanation in Hinglish with analogies |
| **Notes** | 📝 | Structured notes with headings & bullet points |
| **Quiz** | ❓ | 5 MCQs with answers & one-line explanations |
| **Study Plan** | 📅 | Timeline-based plan with daily breakdown |

The selected mode is sent to the backend and dynamically modifies the system prompt.

---

## 🧪 System Prompt

```
You are EduGenie AI, a smart study assistant. Explain everything in
simple Hinglish, step-by-step, with examples and structured formatting.
```

---

## 🛠️ API Contract

`POST /functions/v1/chat`

```json
{
  "messages": [{ "role": "user", "content": "Explain DBMS normalization" }],
  "mode": "notes",
  "temperature": 0.5,
  "topP": 0.9
}
```

Returns a **Server-Sent Events** stream of OpenAI-compatible deltas.

---

## 📜 License

MIT — built with ❤️ for students.
