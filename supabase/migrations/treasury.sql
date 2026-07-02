-- Tesouraria / ledger (Fase A) — base para o relatório financeiro admin.
-- Idempotente: pode rodar mais de uma vez.

-- 1. Saldo PENDENTE do freelancer (dinheiro de cartão ainda não liquidado).
--    PIX cai direto em `balance` (disponível). Cartão (Fase B) entra aqui e só
--    migra para `balance` quando o Pagar.me liquidar (~D+30).
alter table public.account_private
  add column if not exists pending_balance numeric(10,2) not null default 0
  check (pending_balance >= 0);

-- 2. Método de entrada de cada cobrança (para separar Efí × Pagar.me no relatório).
alter table public.payments
  add column if not exists method text not null default 'pix'
  check (method in ('pix', 'card'));

-- 3. Saques de LUCRO do dono (seu "salário"). Registra quanto você já tirou do
--    caixa para si, para o "disponível para sacar" descontar corretamente.
create table if not exists public.owner_withdrawals (
  id         uuid primary key default gen_random_uuid(),
  amount     numeric(10,2) not null check (amount > 0),
  note       text,
  created_at timestamptz not null default now()
);
alter table public.owner_withdrawals enable row level security;
-- Sem policy: só o service_role (admin API) lê/escreve. authenticated/anon bloqueados.

-- 4. Agregados da tesouraria em UMA consulta (evita puxar todas as linhas).
--    SECURITY DEFINER + grant só para service_role (a API admin usa admin client).
create or replace function public.admin_treasury_totals()
returns json
language sql
security definer
set search_path = public
as $$
  select json_build_object(
    'freelancer_available', coalesce((select sum(balance)         from account_private), 0),
    'freelancer_pending',   coalesce((select sum(pending_balance) from account_private), 0),
    'escrow_held',          coalesce((select sum(total_value) from payments where status in ('paid_pending_approval','disputed')), 0),
    'escrow_pix',           coalesce((select sum(total_value) from payments where status in ('paid_pending_approval','disputed') and method = 'pix'), 0),
    'escrow_card',          coalesce((select sum(total_value) from payments where status in ('paid_pending_approval','disputed') and method = 'card'), 0),
    'paid_out',             coalesce((select sum(amount) from withdrawals where status = 'completed'), 0),
    'realized_fee_gross',   coalesce((select sum(value) from job_archives), 0) * 0.17,
    'archived_gross_in',    coalesce((select sum(value) from job_archives), 0) * 1.10,
    'owner_withdrawn',      coalesce((select sum(amount) from owner_withdrawals), 0)
  );
$$;

revoke execute on function public.admin_treasury_totals() from public, anon, authenticated;
grant  execute on function public.admin_treasury_totals() to service_role;
