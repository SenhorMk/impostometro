-- T49 · Lista de espera sem conta (02/12/2026). Rodar UMA vez no SQL Editor do Supabase.
-- Pode rodar de novo sem estragar nada ("if not exists", "create or replace", agendamento refeito).
-- Explicação em docs/lgpd.md (seção "Lista de espera") e no ticket docs/tickets/T49-lista-de-espera-sem-conta.md.
-- Teste local reproduzível: supabase/testes/lista_espera_teste.sql (Postgres 16 puro, sem Supabase).
--
-- O que cria:
--  1. public.lista_espera: e-mail normalizado (único), versão do texto aceito, origem do formulário,
--     data da inscrição, data de apagar (inscrição + 6 meses, decisão do Mateus em 02/12/2026) e
--     data do aviso (aviso único).
--  2. public.lista_espera_limite: limite de abuso COMPARTILHADO entre as instâncias da Vercel.
--     Chave por pessoa = HMAC do IP (IPv6 reduzido ao /64) com um segredo do servidor e a data do
--     dia, então o banco nunca vê o IP. Há também um teto GLOBAL por hora (chaves fixas).
--     Cada chave vive no máximo 1 dia.
--  3. Funções chamadas só pelo servidor do site (chave secreta, papel service_role):
--     lista_espera_inscrever, lista_espera_sair (token do link), lista_espera_sair_email (formulário
--     de saída sem conta), lista_espera_para_aviso e lista_espera_marcar_avisado (envio futuro, só
--     inscrições vigentes), lista_espera_limpar.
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
-- Assinaturas antigas (versão do PR #58 antes da revisão) saem, para não sobrar função solta.
drop function if exists public.lista_espera_inscrever(text, text, text, text, integer, interval);

-- Soma 1 na chave e devolve o total da janela (atômico: insert ... on conflict do update trava a linha).
create or replace function public.lista_espera_contar(p_chave text, p_janela interval)
returns integer
language sql
set search_path = ''
as $$
  insert into public.lista_espera_limite as l (chave) values (p_chave)
  on conflict (chave) do update set
    total = case when l.janela_inicio <= now() - p_janela then 1 else l.total + 1 end,
    janela_inicio = case when l.janela_inicio <= now() - p_janela then now() else l.janela_inicio end
  returning l.total;
$$;

-- Chave fixa do teto global de cada operação (sha256 de um nome, no formato da coluna).
create or replace function public.lista_espera_chave_global(p_operacao text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to('lista-espera:global:' || p_operacao, 'UTF8')), 'hex');
$$;

-- Inscrição. Devolve 'limite' (chave da pessoa ou teto global), 'nova' ou 'existente'.
-- O site responde a mesma mensagem para 'nova' e 'existente' (ninguém descobre quem está na lista).
-- Tudo numa transação: limite e inscrição são atômicos; duas chamadas ao mesmo tempo para o
-- mesmo e-mail geram UMA inscrição. Inscrição VENCIDA que ainda não foi apagada pela limpeza é
-- renovada como nova (novo aceite, novo prazo, sem aviso), e não tratada como "existente".
create or replace function public.lista_espera_inscrever(
  p_email text,
  p_versao text,
  p_origem text,
  p_chave text,
  p_maximo integer default 5,
  p_maximo_global integer default 300,
  p_janela interval default interval '1 hour'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  -- Primeiro a chave da pessoa; só quem passa dela conta no teto global.
  if public.lista_espera_contar(p_chave, p_janela) > p_maximo then
    return 'limite';
  end if;
  if public.lista_espera_contar(public.lista_espera_chave_global('inscricao'), p_janela) > p_maximo_global then
    return 'limite';
  end if;

  insert into public.lista_espera as e (email, aceite_versao, origem)
  values (lower(btrim(p_email)), p_versao, p_origem)
  on conflict (email) do update set
    aceite_versao = excluded.aceite_versao,
    origem = excluded.origem,
    inscrito_em = now(),
    apagar_em = now() + interval '6 months',
    avisado_em = null
  where e.apagar_em <= now()
  returning e.id into v_id;

  -- v_id nulo = já existia e está vigente (nada mudou). Renovação de vencida conta como nova.
  return case when v_id is null then 'existente' else 'nova' end;
end;
$$;

-- Desinscrição pelo link do aviso. O servidor só chama depois de conferir o token (HMAC do id).
create or replace function public.lista_espera_sair(p_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with apagada as (delete from public.lista_espera where id = p_id returning 1)
  select exists (select 1 from apagada);
$$;

-- Desinscrição sem conta e sem link (antes do aviso): pelo formulário, com CAPTCHA conferido no
-- servidor e os mesmos limites. Devolve só 'limite' ou 'ok' (nunca diz se o e-mail estava na lista).
create or replace function public.lista_espera_sair_email(
  p_email text,
  p_chave text,
  p_maximo integer default 5,
  p_maximo_global integer default 100,
  p_janela interval default interval '1 hour'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.lista_espera_contar(p_chave, p_janela) > p_maximo then
    return 'limite';
  end if;
  if public.lista_espera_contar(public.lista_espera_chave_global('saida'), p_janela) > p_maximo_global then
    return 'limite';
  end if;
  delete from public.lista_espera where email = lower(btrim(p_email));
  return 'ok';
end;
$$;

-- Quem pode receber o aviso AGORA: vigente (apagar_em no futuro) e ainda não avisado.
-- Inscrição vencida nunca aparece aqui, mesmo antes da limpeza diária apagar a linha.
-- O envio (operação futura do Mateus) usa SÓ esta função, nunca um select direto na tabela.
create or replace function public.lista_espera_para_aviso(p_agora timestamptz default now())
returns table (id uuid, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.email from public.lista_espera e
  where e.apagar_em > p_agora and e.avisado_em is null
  order by e.inscrito_em;
$$;

-- Marca como avisadas (aviso único). Só marca inscrições vigentes e ainda não avisadas.
create or replace function public.lista_espera_marcar_avisado(p_ids uuid[], p_agora timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
begin
  update public.lista_espera set avisado_em = p_agora
  where id = any (p_ids) and apagar_em > p_agora and avisado_em is null;
  get diagnostics v_total = row_count;
  return v_total;
end;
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

-- Privilégio mínimo: nenhuma função para public/anon/authenticated; só o servidor (service_role)
-- chama as de uso. lista_espera_contar e lista_espera_chave_global são internas (sem SECURITY DEFINER e
-- sem permissão para ninguém: só rodam dentro das funções acima, que executam como dono).
revoke all on function public.lista_espera_contar(text, interval) from public, anon, authenticated, service_role;
revoke all on function public.lista_espera_chave_global(text) from public, anon, authenticated, service_role;
revoke all on function public.lista_espera_inscrever(text, text, text, text, integer, integer, interval) from public, anon, authenticated;
revoke all on function public.lista_espera_sair(uuid) from public, anon, authenticated;
revoke all on function public.lista_espera_sair_email(text, text, integer, integer, interval) from public, anon, authenticated;
revoke all on function public.lista_espera_para_aviso(timestamptz) from public, anon, authenticated;
revoke all on function public.lista_espera_marcar_avisado(uuid[], timestamptz) from public, anon, authenticated;
revoke all on function public.lista_espera_limpar(timestamptz) from public, anon, authenticated;
grant execute on function public.lista_espera_inscrever(text, text, text, text, integer, integer, interval) to service_role;
grant execute on function public.lista_espera_sair(uuid) to service_role;
grant execute on function public.lista_espera_sair_email(text, text, integer, integer, interval) to service_role;
grant execute on function public.lista_espera_para_aviso(timestamptz) to service_role;
grant execute on function public.lista_espera_marcar_avisado(uuid[], timestamptz) to service_role;
grant execute on function public.lista_espera_limpar(timestamptz) to service_role;

-- 4. Limpeza diária às 04h20 (UTC) ---------------------------------------------------------
select cron.unschedule(jobid) from cron.job where jobname = 'limpar_lista_espera';
select cron.schedule('limpar_lista_espera', '20 4 * * *', $$select public.lista_espera_limpar();$$);

comment on table public.lista_espera is 'T49: e-mails para o aviso único de abertura da assinatura. Consentimento; 6 meses desde a inscrição; saída apaga na hora. Escrita só pelo servidor.';
comment on table public.lista_espera_limite is 'T49: limite por chave HMAC diária do IP (o IP não é guardado) e teto global por hora. Apagada depois de 1 dia.';
comment on function public.lista_espera_inscrever(text, text, text, text, integer, integer, interval) is 'T49: limites atômicos + inscrição única; renova vencida. Só service_role.';
comment on function public.lista_espera_sair(uuid) is 'T49: apaga a inscrição (token do link conferido pelo servidor). Só service_role.';
comment on function public.lista_espera_sair_email(text, text, integer, integer, interval) is 'T49: saída sem conta pelo formulário, com limites; resposta neutra. Só service_role.';
comment on function public.lista_espera_para_aviso(timestamptz) is 'T49: inscrições elegíveis para o aviso (vigentes e não avisadas). Só service_role.';
comment on function public.lista_espera_marcar_avisado(uuid[], timestamptz) is 'T49: marca o aviso único, só em inscrições vigentes. Só service_role.';
comment on function public.lista_espera_limpar(timestamptz) is 'T49: apaga inscrições vencidas e chaves de limite antigas. Agendada diariamente.';
