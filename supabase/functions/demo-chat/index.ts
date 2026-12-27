// EduGenie AI: chat for visitors who have not logged in (the /demo page).
//
// POST { messages } → Server-Sent Events, same format as the `chat` function.
//
// There is no account to charge, so two daily caps protect the free AI quota:
//   DEMO_VISITOR_LIMIT  questions per visitor (default 3)
//   DEMO_DAILY_LIMIT    questions for all visitors together (default 30)
// Set DEMO_DAILY_LIMIT=0 to switch live answers off. The page then shows its
// saved sample answers.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { pickProvider } from "../_shared/aiProvider.ts";
import { languageInstruction } from "../chat/language.ts";
import { cleanDemoMessages, MAX_QUESTION_CHARS, visitorId } from "./rules.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Expose-Headers": "x-demo-remaining",
};

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const limitFrom = (name: string, fallback: number) => {
  const value = Number(Deno.env.get(name) ?? fallback);
  return Number.isInteger(value) && value >= 0 ? value : fallback;
};

const DEMO_PROMPT = `You are EduGenie AI, a friendly study assistant. A visitor is trying a short demo.
- Explain simply, step by step, with one everyday example. Stay under 220 words.
- Use markdown: a heading, short bullets, **bold** key terms, and a code block only when the topic needs code.
- Stay within education and learning. Politely redirect anything else.
- If you are not sure, say so honestly.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const provider = pickProvider((name) => Deno.env.get(name), {
    model: Deno.env.get("DEMO_MODEL"),
    // Not the model that chat uses, so the demo can't eat the students' quota.
    groqModel: "openai/gpt-oss-20b",
  });
  if (!url || !serviceKey || !provider) return json({ error: "Server not configured" }, 500);

  const body = await req.json().catch(() => null);
  const messages = cleanDemoMessages(body?.messages);
  if (!messages) {
    return json({ error: "bad_question", message: `Ask one question of up to ${MAX_QUESTION_CHARS} characters.` }, 400);
  }

  const ip =
    req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const visitor = await visitorId(ip, new Date().toISOString().slice(0, 10), serviceKey);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: credit, error: creditError } = await admin.rpc("consume_demo_credit", {
    p_visitor: visitor,
    p_visitor_limit: limitFrom("DEMO_VISITOR_LIMIT", 3),
    p_daily_limit: limitFrom("DEMO_DAILY_LIMIT", 30),
  });
  if (creditError || !credit) {
    console.error("consume_demo_credit failed:", creditError);
    return json({ error: "Could not check the demo limit" }, 500);
  }
  if (!credit.allowed) return json({ error: credit.reason }, 429);

  const refund = async () => {
    const { error } = await admin.rpc("refund_demo_credit", { p_visitor: visitor });
    if (error) console.error("refund_demo_credit failed:", error);
  };

  try {
    const response = await fetch(provider.endpoint, {
      method: "POST",
      headers: provider.headers,
      body: JSON.stringify({
        model: provider.model,
        messages: [{ role: "system", content: `${DEMO_PROMPT}\n\n${languageInstruction(messages)}` }, ...messages],
        stream: true,
        temperature: 0.5,
        max_tokens: 1200,
        ...provider.extraBody,
      }),
    });
    if (!response.ok) {
      console.error("AI error:", response.status, (await response.text()).slice(0, 300));
      await refund();
      return json({ error: "ai_unavailable" }, 503);
    }
    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream", "x-demo-remaining": String(credit.remaining) },
    });
  } catch (e) {
    console.error("demo-chat error:", e);
    await refund();
    return json({ error: "ai_unavailable" }, 503);
  }
});
