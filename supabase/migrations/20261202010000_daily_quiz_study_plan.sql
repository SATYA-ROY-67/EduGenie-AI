-- EduGenie AI: Daily Quiz + AI Study Plan.
--
-- Runs after 20261202000000_auth_daily_limits.sql (needs its tables/functions).
--
-- Privacy: every row belongs to one user and Row Level Security makes sure a
-- student can only ever see their own quizzes and plans.
--
-- Fair play: the quiz answer key lives in a separate table that browsers can't
-- read. Answers are checked on the server by submit_quiz(), so the score and
-- streak can't be faked from the browser.
--
-- New rows are created only by the `study-tools` edge function (service role),
-- which also charges 1 daily message credit per AI generation.

-- ---------------------------------------------------------------------------
-- Quiz attempts (questions without answers)
-- ---------------------------------------------------------------------------
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Day in India time, used for the daily streak.
  quiz_date date not null default (now() at time zone 'Asia/Kolkata')::date,
  subject text not null check (char_length(subject) between 1 and 80),
  topic text check (topic is null or char_length(topic) <= 120),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  -- [{ "q": "...", "options": ["A", "B", "C", "D"] }, ...]
  questions jsonb not null,
  total integer not null check (total > 0),
  -- Chosen option index per question (null = skipped), set by submit_quiz().
  user_answers jsonb,
  score integer check (score is null or score >= 0),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists quiz_attempts_user_date_idx
  on public.quiz_attempts (user_id, quiz_date desc);

alter table public.quiz_attempts enable row level security;

drop policy if exists "Users can read their own quizzes" on public.quiz_attempts;
create policy "Users can read their own quizzes"
  on public.quiz_attempts for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own quizzes" on public.quiz_attempts;
create policy "Users can delete their own quizzes"
  on public.quiz_attempts for delete
  to authenticated
  using (auth.uid() = user_id);
-- No insert/update policies: the edge function creates quizzes and
-- submit_quiz() grades them.

-- ---------------------------------------------------------------------------
-- Answer keys: never readable from the browser
-- ---------------------------------------------------------------------------
create table if not exists public.quiz_answer_keys (
  attempt_id uuid primary key references public.quiz_attempts (id) on delete cascade,
  -- [{ "correct": 0-3, "explanation": "Hinglish explanation" }, ...]
  answers jsonb not null
);

alter table public.quiz_answer_keys enable row level security;
-- Intentionally no policies at all.
revoke all on public.quiz_answer_keys from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Study plans
-- ---------------------------------------------------------------------------
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  subject text not null check (char_length(subject) between 1 and 80),
  exam_date date,
  hours_per_day numeric(3, 1) not null default 2 check (hours_per_day > 0 and hours_per_day <= 16),
  level text not null default 'beginner' check (level in ('beginner', 'average', 'strong')),
  goal text check (goal is null or char_length(goal) <= 300),
  -- { "summary": "...", "days": [{ "day": 1, "title": "...", "tasks": ["..."], "tip": "..." }] }
  plan jsonb not null,
  -- Ticked tasks as "day-task" keys, e.g. ["1-0", "1-2"].
  completed_tasks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists study_plans_user_idx
  on public.study_plans (user_id, created_at desc);

alter table public.study_plans enable row level security;

drop policy if exists "Users can read their own plans" on public.study_plans;
create policy "Users can read their own plans"
  on public.study_plans for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can update their own plans" on public.study_plans;
create policy "Users can update their own plans"
  on public.study_plans for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own plans" on public.study_plans;
create policy "Users can delete their own plans"
  on public.study_plans for delete
  to authenticated
  using (auth.uid() = user_id);

-- Users may only tick tasks or rename a plan, not rewrite who owns it.
revoke insert, update on public.study_plans from anon, authenticated;
grant update (title, completed_tasks, updated_at) on public.study_plans to authenticated;
revoke insert, update on public.quiz_attempts from anon, authenticated;

-- ---------------------------------------------------------------------------
-- get_quiz_stats: streak, totals and average for the signed-in user
-- ---------------------------------------------------------------------------
create or replace function public.get_quiz_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_current integer;
  v_best integer;
  v_total integer;
  v_avg numeric;
  v_done_today integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  with days as (
    select distinct quiz_date
    from public.quiz_attempts
    where user_id = v_uid and status = 'completed'
  ),
  grouped as (
    select quiz_date,
           quiz_date - (row_number() over (order by quiz_date))::integer as grp
    from days
  ),
  runs as (
    select max(quiz_date) as last_day, count(*)::integer as len
    from grouped
    group by grp
  )
  select
    coalesce(max(len), 0),
    -- The streak is alive if the last run ended today or yesterday.
    coalesce(max(len) filter (where last_day >= v_today - 1), 0)
  into v_best, v_current
  from runs;

  select count(*)::integer,
         round(avg(score::numeric * 100 / total))
  into v_total, v_avg
  from public.quiz_attempts
  where user_id = v_uid and status = 'completed';

  select count(*)::integer into v_done_today
  from public.quiz_attempts
  where user_id = v_uid and status = 'completed' and quiz_date = v_today;

  return jsonb_build_object(
    'current_streak', v_current,
    'best_streak', v_best,
    'total_quizzes', v_total,
    'avg_percent', coalesce(v_avg, 0),
    'done_today', v_done_today
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- submit_quiz: grade on the server, return answers + explanations
-- p_answers is a JSON array with the chosen option index (0-3) or null.
-- ---------------------------------------------------------------------------
create or replace function public.submit_quiz(p_attempt_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt public.quiz_attempts%rowtype;
  v_key jsonb;
  v_score integer := 0;
  v_results jsonb := '[]'::jsonb;
  v_chosen jsonb;
  v_correct integer;
  i integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'answers must be an array' using errcode = '22023';
  end if;

  select * into v_attempt
  from public.quiz_attempts
  where id = p_attempt_id and user_id = v_uid
  for update;

  if not found then
    raise exception 'quiz not found' using errcode = 'P0002';
  end if;

  select answers into v_key from public.quiz_answer_keys where attempt_id = p_attempt_id;

  if v_attempt.status = 'in_progress' then
    for i in 0 .. v_attempt.total - 1 loop
      v_chosen := p_answers -> i;
      v_correct := (v_key -> i ->> 'correct')::integer;
      if v_chosen is not null and jsonb_typeof(v_chosen) = 'number'
         and v_chosen::text::integer = v_correct then
        v_score := v_score + 1;
      end if;
    end loop;

    update public.quiz_attempts
       set user_answers = p_answers,
           score = v_score,
           status = 'completed',
           completed_at = now()
     where id = p_attempt_id;
  else
    -- Already submitted: just return the saved result (no regrading).
    v_score := v_attempt.score;
    p_answers := v_attempt.user_answers;
  end if;

  return jsonb_build_object(
    'score', v_score,
    'total', v_attempt.total,
    'answers', p_answers,
    'key', v_key,
    'stats', public.get_quiz_stats()
  );
end;
$$;

-- get_quiz_review: answer key for one of your own COMPLETED quizzes.
create or replace function public.get_quiz_review(p_attempt_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select k.answers
  from public.quiz_answer_keys k
  join public.quiz_attempts a on a.id = k.attempt_id
  where a.id = p_attempt_id
    and a.user_id = auth.uid()
    and a.status = 'completed';
$$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------
revoke all on function public.get_quiz_stats() from public, anon;
revoke all on function public.submit_quiz(uuid, jsonb) from public, anon;
revoke all on function public.get_quiz_review(uuid) from public, anon;

grant execute on function public.get_quiz_stats() to authenticated;
grant execute on function public.submit_quiz(uuid, jsonb) to authenticated;
grant execute on function public.get_quiz_review(uuid) to authenticated;
