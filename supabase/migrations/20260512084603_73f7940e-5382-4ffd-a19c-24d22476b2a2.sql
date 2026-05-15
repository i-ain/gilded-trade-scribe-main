
-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  starting_balance numeric not null default 10000,
  currency text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

-- trades
create table public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trade_date date not null default current_date,
  pair text not null,
  side text not null check (side in ('BUY','SELL')),
  entry_price numeric not null,
  exit_price numeric,
  stop_loss numeric,
  take_profit numeric,
  lot_size numeric not null default 0.01,
  risk_percent numeric,
  pnl numeric,
  rr_ratio numeric,
  setup text,
  market_condition text,
  session text,
  emotion_before text,
  emotion_after text,
  mistakes text,
  lessons text,
  screenshot_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.trades enable row level security;
create policy "own trades all" on public.trades for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index trades_user_date_idx on public.trades(user_id, trade_date desc);

-- trading_rules
create table public.trading_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  rule text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.trading_rules enable row level security;
create policy "own rules all" on public.trading_rules for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- psychology_logs
create table public.psychology_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  fear int not null default 5,
  confidence int not null default 5,
  discipline int not null default 5,
  stability int not null default 5,
  overtrading int not null default 5,
  notes text,
  created_at timestamptz not null default now(),
  unique(user_id, log_date)
);
alter table public.psychology_logs enable row level security;
create policy "own psy all" on public.psychology_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-create profile + default rules on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));

  insert into public.trading_rules (user_id, rule, position) values
    (new.id, 'Never risk more than 2% per trade', 1),
    (new.id, 'Always respect your stop loss', 2),
    (new.id, 'Avoid revenge trading at all costs', 3),
    (new.id, 'Wait for confirmation before entering', 4),
    (new.id, 'Focus on consistency, not profits', 5);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
