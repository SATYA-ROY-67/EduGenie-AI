-- EduGenie AI: per-user plans and daily free message limits.
--
-- Enforcement is server-side: the `chat` edge function calls
-- consume_message_credit() with the service role before it calls the AI
-- provider. Browsers can only READ their own usage (get_my_usage); they cannot
-- write usage rows or change their plan.
--
-- Days are counted in India time (Asia/Kolkata), so the limit resets at
-- midnight IST for students.

-- ---------------------------------------------------------------------------
-- Plans (room for the upcoming Razorpay Pro plan)
-- ---------------------------------------------------------------------------
create table if not exists public.plans (
  id text primary key,
  daily_message_limit integer not null check (daily_message_limit > 0)
);

insert into public.plans (id, daily_message_limit) values
  ('free', 20),
  ('pro', 500)
on conflict (id) do nothing;

alter table public.plans enable row level security;

drop policy if exists "Plans are readable by everyone" on public.plans;
create policy "Plans are readable by everyone"
  on public.plans for select
  using (true);

-- ---------------------------------------------------------------------------
-- Profiles: one row per auth user, holds the user's plan
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' references public.plans (id),
  -- When set, the plan falls back to 'free' after this moment (for Pro expiry).
  plan_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);
-- No insert/update/delete policies: only the server (service role / triggers)
-- may change a profile, so a user can't upgrade themselves.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users that signed up before this migration.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Daily usage counter
-- ---------------------------------------------------------------------------
create table if not exists public.daily_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null,
  message_count integer not null default 0 check (message_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

alter table public.daily_usage enable row level security;

drop policy if exists "Users can read their own usage" on public.daily_usage;
create policy "Users can read their own usage"
  on public.daily_usage for select
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.effective_plan(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select case
        when p.plan_expires_at is not null and p.plan_expires_at <= now() then 'free'
        else p.plan
      end
      from public.profiles p
      where p.id = p_user_id
    ),
    'free'
  );
$$;

create or replace function public.usage_snapshot(p_user_id uuid, p_used integer)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with plan as (
    select public.effective_plan(p_user_id) as id
  )
  select jsonb_build_object(
    'plan', plan.id,
    'used', p_used,
    'limit', pl.daily_message_limit,
    'remaining', greatest(pl.daily_message_limit - p_used, 0),
    -- Next midnight in India time, returned as an absolute timestamp.
    'resets_at', ((now() at time zone 'Asia/Kolkata')::date + 1)::timestamp at time zone 'Asia/Kolkata'
  )
  from plan
  join public.plans pl on pl.id = plan.id;
$$;

-- ---------------------------------------------------------------------------
-- consume_message_credit: atomically count one message if under the limit.
-- Server only (service role). Returns the usage snapshot plus `allowed`.
-- ---------------------------------------------------------------------------
create or replace function public.consume_message_credit(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_limit integer;
  v_used integer;
  v_allowed boolean;
begin
  select pl.daily_message_limit into v_limit
  from public.plans pl
  where pl.id = public.effective_plan(p_user_id);

  insert into public.daily_usage (user_id, usage_date, message_count)
  values (p_user_id, v_today, 0)
  on conflict (user_id, usage_date) do nothing;

  -- Row lock makes concurrent requests from the same user safe.
  update public.daily_usage
     set message_count = message_count + 1,
         updated_at = now()
   where user_id = p_user_id
     and usage_date = v_today
     and message_count < v_limit
  returning message_count into v_used;

  v_allowed := v_used is not null;

  if not v_allowed then
    select message_count into v_used
    from public.daily_usage
    where user_id = p_user_id and usage_date = v_today;
  end if;

  return public.usage_snapshot(p_user_id, v_used) || jsonb_build_object('allowed', v_allowed);
end;
$$;

-- refund_message_credit: give a credit back when the AI call itself failed.
create or replace function public.refund_message_credit(p_user_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.daily_usage
     set message_count = greatest(message_count - 1, 0),
         updated_at = now()
   where user_id = p_user_id
     and usage_date = (now() at time zone 'Asia/Kolkata')::date;
$$;

-- get_my_usage: read-only, for the signed-in user's UI.
create or replace function public.get_my_usage()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_used integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select coalesce(
    (select message_count from public.daily_usage
      where user_id = v_uid
        and usage_date = (now() at time zone 'Asia/Kolkata')::date),
    0
  ) into v_used;

  return public.usage_snapshot(v_uid, v_used);
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------
revoke all on function public.effective_plan(uuid) from public, anon, authenticated;
revoke all on function public.usage_snapshot(uuid, integer) from public, anon, authenticated;
revoke all on function public.consume_message_credit(uuid) from public, anon, authenticated;
revoke all on function public.refund_message_credit(uuid) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.get_my_usage() from public, anon;

grant execute on function public.consume_message_credit(uuid) to service_role;
grant execute on function public.refund_message_credit(uuid) to service_role;
grant execute on function public.get_my_usage() to authenticated;
