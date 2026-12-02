-- T49 · Lista de espera sem conta (02/12/2026). Rodar UMA vez no SQL Editor do Supabase.
-- Pode rodar de novo sem estragar nada ("if not exists", "create or replace", agendamento refeito).
-- Explicação em docs/lgpd.md (seção "Lista de espera") e no ticket docs/tickets/T49-lista-de-espera-sem-conta.md.
--
-- O que cria:
--  1. public.lista_espera: e-mail normalizado (único), versão do texto aceito, origem do formulário,
--     data da inscrição e data de apagar (inscrição + 6 meses, decisão do Mateus em 02/12/2026).
--  2. public.lista_espera_limite: limite de abuso COMPARTILHADO entre as instâncias da Vercel.
--     A chave é um HMAC do IP com um segredo do servidor e a data do dia (troca todo dia), então o
--     banco nunca vê o IP. Cada chave vive no máximo 1 dia.
--  3. Funções chamadas só pelo servidor do site (chave secreta, papel service_role):
--     lista_espera_inscrever, lista_espera_sair, lista_espera_limpar.
--  4. Limpeza diária (pg_cron) das inscrições vencidas e das chaves de limite antigas.
--
-- Ninguém de fora (anon) nem conta logada (authenticated) lê, lista ou grava estas tabelas:
-- RLS ligada, sem nenhuma policy, e sem permissão nas tabelas e funções.

-- 1. Inscrições --------------------------------------------------------------------------
create table if not exists public.lista_espera (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (char_length(email) between 6 and 254 and email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  aceite_versao text not null check (char_length(aceite_versao) between 1 and 40),
  origem text not null default 'site' check (origem in ('site', 'planos', 'resultado')),
  inscrito_em timestamptz not null default now(),
  apagar_em timestamptz not null default (now() + interval '6 months'),
  avisado_em timestamptz
);

-- 2. Limite de abuso ---------------------------------------------------------------------
create table if not exists public.lista_espera_limite (
  chave text primary key check (chave ~ '^[0-9a-f]{64}$'),
  janela_inicio timestamptz not null default now(),
  total integer not null default 1 check (total > 0)
);

alter table public.lista_espera enable row level security;
alter table public.lista_espera_limite enable row level security;

revoke all on public.lista_espera, public.lista_espera_limite from public, anon, authenticated;
grant all on public.lista_espera, public.lista_espera_limite to service_role;

-- 3. Funções -----------------------------------------------------------------------------

-- Inscrição. Devolve 'limite' (passou do limite da chave), 'nova' ou 'existente'.
-- O site responde a mesma mensagem para 'nova' e 'existente' (ninguém descobre quem está na lista).
-- Tudo numa transação: limite e inscrição são atômicos; duas chamadas ao mesmo tempo para o
-- mesmo e-mail geram UMA inscrição ('nova' para uma, 'existente' para a outra).
create or replace function public.lista_espera_inscrever(
  p_email text,
  p_versao text,
  p_origem text,
  p_chave text,
  p_maximo integer default 5,
  p_janela interval default interval '1 hour'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_id uuid;
begin
  insert into public.lista_espera_limite as l (chave) values (p_chave)
  on conflict (chave) do update set
    total = case when l.janela_inicio <= now() - p_janela then 1 else l.total + 1 end,
    janela_inicio = case when l.janela_inicio <= now() - p_janela then now() else l.janela_inicio end
  returning l.total into v_total;

  if v_total > p_maximo then
    return 'limite';
  end if;

  insert into public.lista_espera (email, aceite_versao, origem)
  values (lower(btrim(p_email)), p_versao, p_origem)
  on conflict (email) do nothing
  returning id into v_id;

  return case when v_id is null then 'existente' else 'nova' end;
end;
$$;

-- Desinscrição. O servidor só chama depois de conferir o token (HMAC do id). Apaga na hora.
create or replace function public.lista_espera_sair(p_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with apagada as (delete from public.lista_espera where id = p_id returning 1)
  select exists (select 1 from apagada);
$$;

-- Limpeza: inscrições vencidas (6 meses) e chaves de limite com mais de 1 dia.
-- p_agora existe para testar com relógio controlado; o agendamento usa now().
create or replace function public.lista_espera_limpar(p_agora timestamptz default now())
returns table (inscricoes integer, chaves integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.lista_espera where apagar_em <= p_agora;
  get diagnostics inscricoes = row_count;
  delete from public.lista_espera_limite where janela_inicio <= p_agora - interval '1 day';
  get diagnostics chaves = row_count;
  return next;
end;
$$;

revoke all on function public.lista_espera_inscrever(text, text, text, text, integer, interval) from public, anon, authenticated;
revoke all on function public.lista_espera_sair(uuid) from public, anon, authenticated;
revoke all on function public.lista_espera_limpar(timestamptz) from public, anon, authenticated;
grant execute on function public.lista_espera_inscrever(text, text, text, text, integer, interval) to service_role;
grant execute on function public.lista_espera_sair(uuid) to service_role;
grant execute on function public.lista_espera_limpar(timestamptz) to service_role;

-- 4. Limpeza diária às 04h20 (UTC) ---------------------------------------------------------
select cron.unschedule(jobid) from cron.job where jobname = 'limpar_lista_espera';
select cron.schedule('limpar_lista_espera', '20 4 * * *', $$select public.lista_espera_limpar();$$);

comment on table public.lista_espera is 'T49: e-mails para o aviso único de abertura da assinatura. Consentimento; 6 meses desde a inscrição; desinscrição apaga na hora. Escrita só pelo servidor.';
comment on table public.lista_espera_limite is 'T49: limite de inscrições por chave HMAC diária do IP (o IP não é guardado). Apagada depois de 1 dia.';
comment on function public.lista_espera_inscrever(text, text, text, text, integer, interval) is 'T49: limite atômico + inscrição única. Só service_role.';
comment on function public.lista_espera_sair(uuid) is 'T49: apaga a inscrição (token conferido pelo servidor). Só service_role.';
comment on function public.lista_espera_limpar(timestamptz) is 'T49: apaga inscrições vencidas e chaves de limite antigas. Agendada diariamente.';
