-- Free plan: 20 -> 50 messages per day.
update public.plans set daily_message_limit = 50 where id = 'free';
