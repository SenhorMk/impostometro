-- T69 · Agentic completo: o assistente de IA PROPÕE, a pessoa APROVA no site.
--
-- Ações sensíveis (guardar uma importação no histórico, apagar um cálculo) não são feitas pelo
-- assistente. Ele cria um pedido de aprovação (ferramenta pedir_aprovacao) e a pessoa decide em
-- Minha conta > Pendências e aprovações. Só quando ela clica "Aprovar" o servidor do site faz a
-- ação, com a sessão normal dela (token de assistente é recusado na rota de decidir).
--
-- O que fica guardado (LGPD, item "aprovacoes-assistente" em site/src/lib/privacidade.ts):
--   - o resumo da ação (texto curto montado pelo site, sem XML), a ação, a empresa, a situação,
--     as datas e o nome do aplicativo do assistente (client_id);
--   - dados: o necessário para fazer a ação (o cálculo pronto, sem cliente final, ou o id do
--     cálculo a apagar). Esvaziado assim que a pessoa decide ou o pedido vence (7 dias).
--   - Tudo apagado 90 dias depois de criado (limpeza diária).
-- Só o servidor do site (chave secreta) cria e decide. A pessoa (e o assistente dela) leem.
-- Depende do SQL 20261210180000 (T67) por causa da empresa e do histórico; pode rodar depois dele.

create table if not exists public.aprovacoes_assistente (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  empresa_id uuid references public.empresas(id) on delete cascade,
  acao text not null check (acao in ('guardar_importacao', 'apagar_calculo')),
  resumo text not null check (char_length(resumo) between 1 and 400),
  dados jsonb not null default '{}'::jsonb check (pg_column_size(dados) <= 2000000),
  situacao text not null default 'pendente' check (situacao in ('pendente', 'aprovada', 'recusada', 'vencida', 'falhou')),
  assistente text check (assistente is null or char_length(assistente) <= 80),
  motivo text check (motivo is null or char_length(motivo) <= 300),
  criada_em timestamptz not null default now(),
  vence_em timestamptz not null default now() + interval '7 days',
  decidida_em timestamptz
);

create index if not exists aprovacoes_assistente_usuario on public.aprovacoes_assistente (usuario_id, criada_em desc);

alter table public.aprovacoes_assistente enable row level security;

-- A pessoa lê os próprios pedidos. O assistente dela também (para saber se foi aprovado).
drop policy if exists ler_as_proprias_aprovacoes on public.aprovacoes_assistente;
create policy ler_as_proprias_aprovacoes on public.aprovacoes_assistente
  for select to authenticated
  using (usuario_id = (select auth.uid()));
-- Sem regra de insert/update/delete: só o servidor (service_role) grava.

revoke insert, update, delete on public.aprovacoes_assistente from anon, authenticated;

comment on table public.aprovacoes_assistente is 'T69: pedidos de aprovação criados por assistentes de IA. A pessoa aprova ou recusa no site; só o servidor grava.';

-- Até 20 pedidos esperando por conta (evita um assistente enchendo a conta de pedidos).
create or replace function public.limitar_aprovacoes_assistente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.aprovacoes_assistente a
      where a.usuario_id = new.usuario_id and a.situacao = 'pendente' and a.vence_em > now()) >= 20 then
    raise exception 'Limite de 20 pedidos esperando aprovação. Aprove ou recuse alguns no site.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.limitar_aprovacoes_assistente() from public, anon, authenticated;

drop trigger if exists limitar_aprovacoes_assistente on public.aprovacoes_assistente;
create trigger limitar_aprovacoes_assistente before insert on public.aprovacoes_assistente
  for each row execute function public.limitar_aprovacoes_assistente();

-- Limpeza diária: pedido vencido perde os dados; tudo com mais de 90 dias sai.
create or replace function public.limpar_aprovacoes_assistente()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.aprovacoes_assistente
     set situacao = 'vencida', dados = '{}'::jsonb
   where situacao = 'pendente' and vence_em <= now();
  delete from public.aprovacoes_assistente where criada_em < now() - interval '90 days';
$$;

revoke all on function public.limpar_aprovacoes_assistente() from public, anon, authenticated;

do $$
begin
  perform cron.unschedule('limpar_aprovacoes_assistente');
exception when others then
  null;
end;
$$;
select cron.schedule('limpar_aprovacoes_assistente', '50 4 * * *', $$select public.limpar_aprovacoes_assistente();$$);
