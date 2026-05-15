
-- 1. accounts table
CREATE TABLE public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  broker text,
  account_type text NOT NULL DEFAULT 'Demo',
  currency text NOT NULL DEFAULT 'USD',
  starting_balance numeric NOT NULL DEFAULT 10000,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own accounts all" ON public.accounts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_accounts_user ON public.accounts(user_id);

-- 2. add account_id to trades + psychology_logs
ALTER TABLE public.trades ADD COLUMN account_id uuid REFERENCES public.accounts(id) ON DELETE CASCADE;
ALTER TABLE public.psychology_logs ADD COLUMN account_id uuid REFERENCES public.accounts(id) ON DELETE CASCADE;

CREATE INDEX idx_trades_account ON public.trades(account_id);
CREATE INDEX idx_psy_account ON public.psychology_logs(account_id);

-- 3. backfill default account per user
INSERT INTO public.accounts (user_id, name, broker, account_type, currency, starting_balance, is_default)
SELECT p.id, 'Main Account', 'Default', 'Live', p.currency, p.starting_balance, true
FROM public.profiles p;

-- 4. link existing trades/psychology to default account
UPDATE public.trades t
SET account_id = a.id
FROM public.accounts a
WHERE a.user_id = t.user_id AND a.is_default = true AND t.account_id IS NULL;

UPDATE public.psychology_logs pl
SET account_id = a.id
FROM public.accounts a
WHERE a.user_id = pl.user_id AND a.is_default = true AND pl.account_id IS NULL;

-- 5. update psychology unique constraint to be per account
ALTER TABLE public.psychology_logs DROP CONSTRAINT psychology_logs_user_id_log_date_key;
ALTER TABLE public.psychology_logs ADD CONSTRAINT psychology_logs_account_log_date_key UNIQUE (account_id, log_date);

-- 6. update new-user trigger to also create a default account
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  acc_id uuid;
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));

  insert into public.accounts (user_id, name, broker, account_type, currency, starting_balance, is_default)
  values (new.id, 'Main Account', 'Default', 'Live', 'USD', 10000, true)
  returning id into acc_id;

  insert into public.trading_rules (user_id, rule, position) values
    (new.id, 'Never risk more than 2% per trade', 1),
    (new.id, 'Always respect your stop loss', 2),
    (new.id, 'Avoid revenge trading at all costs', 3),
    (new.id, 'Wait for confirmation before entering', 4),
    (new.id, 'Focus on consistency, not profits', 5);
  return new;
end;
$function$;
