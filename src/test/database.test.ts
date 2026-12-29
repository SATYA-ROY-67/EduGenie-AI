// @vitest-environment node
//
// Runs the real migrations in an in-memory Postgres (PGlite) and tests the
// limits, grading and row security that the app depends on.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const DIR = "supabase/migrations";
const ASHA = "00000000-0000-0000-0000-000000000001";
const VIKRAM = "00000000-0000-0000-0000-000000000002";
let db: PGlite;

const call = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<{ r: T }>(`select ${sql} as r`, params)).rows[0].r;

/** Run queries the way Supabase does for a logged-in browser. */
const as = async <T>(userId: string, fn: () => Promise<T>): Promise<T> => {
  await db.exec(`set role authenticated; set request.jwt.sub = '${userId}'`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role; reset request.jwt.sub");
  }
};

beforeAll(async () => {
  db = new PGlite();
  // The parts of Supabase that the migrations expect to find.
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  `);
  for (const file of readdirSync(DIR).sort()) await db.exec(readFileSync(`${DIR}/${file}`, "utf8"));
  await db.query("insert into auth.users values ($1), ($2)", [ASHA, VIKRAM]);
}, 60_000);

describe("daily message limit", () => {
  it("stops at the plan's limit and a refund gives one message back", async () => {
    await db.exec("update plans set daily_message_limit = 2 where id = 'free'");
    const consume = () => call("consume_message_credit($1)", [ASHA]);
    expect(await consume()).toMatchObject({ allowed: true, used: 1, remaining: 1 });
    expect(await consume()).toMatchObject({ allowed: true, used: 2, remaining: 0 });
    expect(await consume()).toMatchObject({ allowed: false, used: 2 });
    await db.query("select refund_message_credit($1)", [ASHA]);
    expect(await consume()).toMatchObject({ allowed: true, used: 2 });
  });

  it("treats an expired Pro plan as free", async () => {
    await db.query("update profiles set plan = 'pro', plan_expires_at = now() + interval '1 day' where id = $1", [VIKRAM]);
    expect(await call("effective_plan($1)", [VIKRAM])).toBe("pro");
    await db.query("update profiles set plan_expires_at = now() - interval '1 day' where id = $1", [VIKRAM]);
    expect(await call("effective_plan($1)", [VIKRAM])).toBe("free");
  });

  it("can't be changed from the browser", async () => {
    await as(ASHA, async () => {
      await expect(db.query("select consume_message_credit($1)", [ASHA])).rejects.toThrow(/permission denied/);
      const res = await db.query("update profiles set plan = 'pro' where id = $1", [ASHA]);
      expect(res.affectedRows).toBe(0);
    });
  });
});

describe("quiz", () => {
  const QUIZ = "00000000-0000-0000-0000-0000000000aa";

  beforeAll(async () => {
    await db.query("insert into quiz_attempts (id, user_id, subject, questions, total) values ($1, $2, 'DBMS', '[]', 3)", [QUIZ, ASHA]);
    await db.query("insert into quiz_answer_keys values ($1, $2)", [
      QUIZ,
      JSON.stringify([0, 1, 2].map((correct) => ({ correct, explanation: "" }))),
    ]);
  });

  it("hides the answer key and other students' quizzes", async () => {
    await as(ASHA, () => expect(db.query("select * from quiz_answer_keys")).rejects.toThrow(/permission denied/));
    expect(await as(ASHA, () => call("get_quiz_review($1)", [QUIZ]))).toBeNull(); // not finished yet
    await as(VIKRAM, async () => {
      expect((await db.query("select * from quiz_attempts")).rows).toHaveLength(0);
      await expect(db.query("select submit_quiz($1, '[0,1,2]')", [QUIZ])).rejects.toThrow(/quiz not found/);
    });
  });

  it("grades on the server once, and starts the streak", async () => {
    const submit = (answers: string) => as(ASHA, () => call("submit_quiz($1, $2::jsonb)", [QUIZ, answers]));
    expect(await submit("[0,null,2]")).toMatchObject({ score: 2, total: 3, stats: { current_streak: 1 } });
    expect(await submit("[0,1,2]")).toMatchObject({ score: 2 }); // no second try
  });
});

describe("demo limit", () => {
  const ask = (visitor: string) => call("consume_demo_credit($1, 2, 3)", [visitor]);

  it("limits each visitor, then everyone together", async () => {
    expect(await ask("a")).toEqual({ allowed: true, remaining: 1 });
    expect(await ask("a")).toEqual({ allowed: true, remaining: 0 });
    expect(await ask("a")).toMatchObject({ allowed: false, reason: "visitor_limit" });
    expect(await ask("b")).toMatchObject({ allowed: true });
    expect(await ask("b")).toMatchObject({ allowed: false, reason: "demo_busy" });
    await db.query("select refund_demo_credit('b')");
    expect(await ask("c")).toMatchObject({ allowed: true });
  });

  it("deletes earlier days and is closed to browsers", async () => {
    await db.exec("insert into demo_usage values ('2020-01-01', 'old', 1)");
    await ask("d");
    expect((await db.query("select * from demo_usage where visitor = 'old'")).rows).toHaveLength(0);
    await as(ASHA, () => expect(db.query("select * from demo_usage")).rejects.toThrow(/permission denied/));
    await as(ASHA, () => expect(ask("e")).rejects.toThrow(/permission denied/));
  });
});
