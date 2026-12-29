-- EduGenie AI: daily limits for the public /demo page (visitors without login).
--
-- `visitor` is a keyed hash made by the demo-chat function. It changes every
-- day, and rows from earlier days are deleted, so no IP address is ever stored.
-- The row with visitor '*' counts every demo question of that day.

create table if not exists public.demo_usage (
  usage_date date not null,
  visitor text not null,
  message_count integer not null default 0 check (message_count >= 0),
  primary key (usage_date, visitor)
);

alter table public.demo_usage enable row level security;
-- Intentionally no policies: only the server may read or write this table.
revoke all on public.demo_usage from anon, authenticated;

create or replace function public.consume_demo_credit(
  p_visitor text,
  p_visitor_limit integer,
  p_daily_limit integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_all integer;
  v_mine integer;
begin
  delete from public.demo_usage where usage_date < v_today;

  insert into public.demo_usage (usage_date, visitor)
  values (v_today, '*'), (v_today, p_visitor)
  on conflict do nothing;

  -- Locking the shared row makes simultaneous requests wait for each other.
  select message_count into v_all from public.demo_usage
   where usage_date = v_today and visitor = '*' for update;
  select message_count into v_mine from public.demo_usage
   where usage_date = v_today and visitor = p_visitor;

  if v_mine >= p_visitor_limit then
    return jsonb_build_object('allowed', false, 'reason', 'visitor_limit', 'remaining', 0);
  end if;
  if v_all >= p_daily_limit then
    return jsonb_build_object('allowed', false, 'reason', 'demo_busy', 'remaining', p_visitor_limit - v_mine);
  end if;

  update public.demo_usage set message_count = message_count + 1
   where usage_date = v_today and visitor in ('*', p_visitor);
  return jsonb_build_object('allowed', true, 'remaining', p_visitor_limit - v_mine - 1);
end;
$$;

-- Give the question back when the AI call itself failed.
create or replace function public.refund_demo_credit(p_visitor text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.demo_usage
     set message_count = greatest(message_count - 1, 0)
   where usage_date = (now() at time zone 'Asia/Kolkata')::date
     and visitor in ('*', p_visitor);
$$;

revoke all on function public.consume_demo_credit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.refund_demo_credit(text) from public, anon, authenticated;
grant execute on function public.consume_demo_credit(text, integer, integer) to service_role;
grant execute on function public.refund_demo_credit(text) to service_role;
