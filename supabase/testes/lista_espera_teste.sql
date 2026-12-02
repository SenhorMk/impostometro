-- Teste local da migração da lista de espera (T49). NÃO rodar no Supabase de produção.
-- Roda num Postgres 16 vazio, sem Supabase: cria os papéis e um pg_cron de mentira, aplica a
-- migração DUAS vezes e confere as regras. Qualquer falha para o script com erro.
--
--   createdb lista_teste
--   psql -v ON_ERROR_STOP=1 -d lista_teste -f supabase/testes/lista_espera_teste.sql
--
-- Concorrência (20 inscrições simultâneas do mesmo e-mail) fica no script de shell
-- supabase/testes/lista_espera_concorrencia.sh, porque precisa de várias conexões.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- Ambiente parecido com o Supabase ---------------------------------------------------------
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role bypassrls; end if;
end $$;
create schema if not exists cron;
create table if not exists cron.job (jobid serial, jobname text, schedule text, command text);
create or replace function cron.schedule(n text, s text, c text) returns int language sql as $$ insert into cron.job (jobname, schedule, command) values (n, s, c) returning jobid $$;
create or replace function cron.unschedule(id int) returns bool language sql as $$ delete from cron.job where jobid = id returning true $$;
-- Default privileges do Supabase: tabelas e funções novas no public nascem com permissão para anon/authenticated.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

\ir ../migrations/20261202120000_lista_espera.sql
\ir ../migrations/20261202120000_lista_espera.sql

-- 1. Agendamento: um único job depois de rodar duas vezes --------------------------------
do $$ begin
  assert (select count(*) from cron.job where jobname = 'limpar_lista_espera') = 1, 'cron duplicado';
end $$;

-- 2. Privilégio mínimo -------------------------------------------------------------------
do $$
declare
  papel text;
  tabela text;
begin
  foreach papel in array array['anon', 'authenticated'] loop
    foreach tabela in array array['public.lista_espera', 'public.lista_espera_limite'] loop
      assert not has_table_privilege(papel, tabela, 'select'), papel || ' lê ' || tabela;
      assert not has_table_privilege(papel, tabela, 'insert'), papel || ' grava ' || tabela;
      assert not has_table_privilege(papel, tabela, 'update'), papel || ' altera ' || tabela;
      assert not has_table_privilege(papel, tabela, 'delete'), papel || ' apaga ' || tabela;
    end loop;
    assert not has_function_privilege(papel, 'public.lista_espera_inscrever(text, text, text, text, integer, integer, interval)', 'execute'), papel || ' inscreve';
    assert not has_function_privilege(papel, 'public.lista_espera_sair(uuid)', 'execute'), papel || ' sai por id';
    assert not has_function_privilege(papel, 'public.lista_espera_sair_email(text, text, integer, integer, interval)', 'execute'), papel || ' sai por e-mail';
    assert not has_function_privilege(papel, 'public.lista_espera_para_aviso(timestamptz)', 'execute'), papel || ' lista elegíveis';
    assert not has_function_privilege(papel, 'public.lista_espera_marcar_avisado(uuid[], timestamptz)', 'execute'), papel || ' marca aviso';
    assert not has_function_privilege(papel, 'public.lista_espera_limpar(timestamptz)', 'execute'), papel || ' limpa';
  end loop;
  foreach papel in array array['anon', 'authenticated', 'service_role'] loop
    assert not has_function_privilege(papel, 'public.lista_espera_contar(text, interval)', 'execute'), papel || ' chama contar';
    assert not has_function_privilege(papel, 'public.lista_espera_chave_global(text)', 'execute'), papel || ' chama chave_global';
  end loop;
  assert has_function_privilege('service_role', 'public.lista_espera_inscrever(text, text, text, text, integer, integer, interval)', 'execute'), 'service_role sem inscrever';
  assert (select relrowsecurity from pg_class where oid = 'public.lista_espera'::regclass), 'RLS desligada';
  assert (select relrowsecurity from pg_class where oid = 'public.lista_espera_limite'::regclass), 'RLS desligada no limite';
  assert (select count(*) from pg_policies where tablename in ('lista_espera', 'lista_espera_limite')) = 0, 'policy inesperada';
  -- Todas as SECURITY DEFINER com search_path vazio.
  assert not exists (
    select from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'lista_espera%' and p.prosecdef
      and not coalesce(p.proconfig @> array['search_path=""'], false)
  ), 'SECURITY DEFINER sem search_path vazio';
  -- A função antiga (antes da revisão) não sobrou.
  assert to_regprocedure('public.lista_espera_inscrever(text, text, text, text, integer, interval)') is null, 'assinatura antiga sobrou';
end $$;

set role anon;
do $$ begin
  begin
    perform count(*) from public.lista_espera;
    assert false, 'anon conseguiu ler';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lista_espera_inscrever('x@exemplo.com', 'v', 'site', repeat('c', 64));
    assert false, 'anon conseguiu inscrever';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 3. Inscrição, normalização, duplicidade, limite por chave --------------------------------
set role service_role;
do $$
declare
  k text := repeat('a', 64);
begin
  assert public.lista_espera_inscrever('  Fulano@Exemplo.COM ', 'v1', 'planos', k) = 'nova', 'primeira não é nova';
  assert public.lista_espera_inscrever('fulano@exemplo.com', 'v1', 'planos', k) = 'existente', 'repetida não é existente';
  assert (select email from public.lista_espera) = 'fulano@exemplo.com', 'não normalizou';
  assert (select apagar_em = inscrito_em + interval '6 months' from public.lista_espera), 'prazo não é 6 meses';
  perform public.lista_espera_inscrever('b@exemplo.com', 'v1', 'site', k);
  perform public.lista_espera_inscrever('c@exemplo.com', 'v1', 'site', k);
  perform public.lista_espera_inscrever('d@exemplo.com', 'v1', 'site', k);
  assert public.lista_espera_inscrever('e@exemplo.com', 'v1', 'site', k) = 'limite', '6ª da mesma chave passou';
  assert not exists (select from public.lista_espera where email = 'e@exemplo.com'), 'gravou acima do limite';
  assert public.lista_espera_inscrever('e@exemplo.com', 'v1', 'site', repeat('b', 64)) = 'nova', 'outra chave barrada';
end $$;

-- Dado inválido: recusado e o contador NÃO sobe (transação desfeita).
do $$ begin
  begin
    perform public.lista_espera_inscrever('invalido', 'v1', 'site', repeat('d', 64));
    assert false, 'aceitou e-mail inválido';
  exception when check_violation then null;
  end;
  begin
    perform public.lista_espera_inscrever('ok@exemplo.com', 'v1', 'hack', repeat('d', 64));
    assert false, 'aceitou origem desconhecida';
  exception when check_violation then null;
  end;
  assert not exists (select from public.lista_espera_limite where chave = repeat('d', 64)), 'contou tentativa recusada';
end $$;
reset role;

-- Janela vencida zera o contador da chave.
update public.lista_espera_limite set janela_inicio = now() - interval '61 minutes' where chave = repeat('a', 64);
set role service_role;
do $$ begin
  assert public.lista_espera_inscrever('f@exemplo.com', 'v1', 'site', repeat('a', 64)) = 'nova', 'janela vencida não zerou';
end $$;

-- 4. Teto global por hora -----------------------------------------------------------------
do $$
declare
  i integer;
begin
  truncate public.lista_espera_limite;
  for i in 1..3 loop
    assert public.lista_espera_inscrever('g' || i || '@exemplo.com', 'v1', 'site', lpad(to_hex(i), 64, '0'), 5, 3) = 'nova', 'teto global cedo demais';
  end loop;
  assert public.lista_espera_inscrever('g4@exemplo.com', 'v1', 'site', lpad(to_hex(4), 64, '0'), 5, 3) = 'limite', 'teto global não segurou';
  truncate public.lista_espera_limite;
end $$;

-- 5. Vencida antes da limpeza: não é elegível, não é marcada e é renovada se a pessoa voltar ----
reset role;
update public.lista_espera set inscrito_em = now() - interval '7 months', apagar_em = now() - interval '1 month' where email = 'b@exemplo.com';
set role service_role;
do $$
declare
  ids uuid[];
begin
  assert not exists (select from public.lista_espera_para_aviso() where email = 'b@exemplo.com'), 'vencida é elegível';
  assert exists (select from public.lista_espera_para_aviso() where email = 'c@exemplo.com'), 'vigente não é elegível';
  select array_agg(id) into ids from public.lista_espera where email in ('b@exemplo.com', 'c@exemplo.com');
  assert public.lista_espera_marcar_avisado(ids) = 1, 'marcou vencida';
  assert public.lista_espera_marcar_avisado(ids) = 0, 'marcou duas vezes';
  assert not exists (select from public.lista_espera_para_aviso() where email = 'c@exemplo.com'), 'avisada continua elegível';
  -- A pessoa da inscrição vencida volta: vira nova, com prazo novo e sem aviso.
  assert public.lista_espera_inscrever('b@exemplo.com', 'v2', 'resultado', repeat('e', 64)) = 'nova', 'vencida não renovou';
  assert (select apagar_em > now() + interval '5 months' and aceite_versao = 'v2' and avisado_em is null
          from public.lista_espera where email = 'b@exemplo.com'), 'renovação incompleta';
  assert exists (select from public.lista_espera_para_aviso() where email = 'b@exemplo.com'), 'renovada não elegível';
end $$;

-- 6. Saída: por id (link do aviso) e por e-mail (formulário sem conta) ----------------------
do $$
declare
  v_id uuid;
begin
  select id into v_id from public.lista_espera where email = 'd@exemplo.com';
  assert public.lista_espera_sair(v_id), 'não saiu por id';
  assert not public.lista_espera_sair(v_id), 'saiu duas vezes';
  assert public.lista_espera_sair_email(' C@Exemplo.com ', repeat('f', 64)) = 'ok', 'saída por e-mail falhou';
  assert not exists (select from public.lista_espera where email = 'c@exemplo.com'), 'saída por e-mail não apagou';
  assert public.lista_espera_sair_email('ninguem@exemplo.com', repeat('f', 64)) = 'ok', 'saída revela inexistente';
  perform public.lista_espera_sair_email('x1@exemplo.com', repeat('f', 64));
  perform public.lista_espera_sair_email('x2@exemplo.com', repeat('f', 64));
  perform public.lista_espera_sair_email('x3@exemplo.com', repeat('f', 64));
  assert public.lista_espera_sair_email('fulano@exemplo.com', repeat('f', 64)) = 'limite', 'saída sem limite';
  assert exists (select from public.lista_espera where email = 'fulano@exemplo.com'), 'apagou acima do limite';
end $$;

-- 7. Limpeza com relógio controlado: fronteira e reexecução ------------------------------
reset role;
truncate public.lista_espera, public.lista_espera_limite;
insert into public.lista_espera (email, aceite_versao, inscrito_em, apagar_em) values
  ('vence@exemplo.com', 'v1', '2026-06-02 00:00+00', '2026-12-02 00:00+00'),
  ('fica@exemplo.com', 'v1', '2026-06-03 00:00+00', '2026-12-03 00:00+00');
insert into public.lista_espera_limite (chave, janela_inicio) values
  (repeat('1', 64), '2026-12-01 00:00+00'), (repeat('2', 64), '2026-12-01 00:00:01+00');
set role service_role;
do $$
declare
  r record;
begin
  select * into r from public.lista_espera_limpar('2026-12-01 23:59:59+00');
  assert r.inscricoes = 0 and r.chaves = 0, 'apagou antes da fronteira';
  select * into r from public.lista_espera_limpar('2026-12-02 00:00+00');
  assert r.inscricoes = 1 and r.chaves = 1, 'não apagou na fronteira';
  select * into r from public.lista_espera_limpar('2026-12-02 00:00+00');
  assert r.inscricoes = 0 and r.chaves = 0, 'reexecução apagou de novo';
  assert (select string_agg(email, ',') from public.lista_espera) = 'fica@exemplo.com', 'sobrou errado';
end $$;
reset role;

select 'lista_espera_teste: todas as conferências passaram' as resultado;
