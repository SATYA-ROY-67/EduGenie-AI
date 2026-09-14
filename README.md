# 🧞 EduGenie AI – Your Personal AI Study Companion

A modern, ChatGPT-style **AI study companion for students**. Built with React + TypeScript + Tailwind + Supabase Edge Functions.

EduGenie AI explains concepts in **simple Hinglish**, generates **structured notes**, creates **MCQ quizzes**, and builds **personalized study plans** — all from one beautiful interface.

![EduGenie AI banner](https://placehold.co/1200x400/6d4cf2/ffffff/png?text=EduGenie+AI)

---

## ✨ Features

- 💬 **Multi-mode AI** — Chat, Notes, Quiz, and Study Plan modes
- ⚡ **Real-time streaming** — Token-by-token typing effect
- 📂 **Chat history** — Stored locally, switch between conversations instantly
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
