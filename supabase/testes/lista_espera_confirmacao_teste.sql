-- Teste local da confirmação por e-mail da lista de espera (T54). NÃO rodar no Supabase de produção.
-- Roda num Postgres 16 vazio, sem Supabase: cria papéis e um pg_cron de mentira, aplica a migração
-- do T49 e a do T54 DUAS vezes e confere as regras. Qualquer falha para o script com erro.
--
--   createdb lista_confirmacao
--   psql -v ON_ERROR_STOP=1 -d lista_confirmacao -f supabase/testes/lista_espera_confirmacao_teste.sql
--
-- O relógio é controlado mexendo nas datas das linhas (apagar_em, confirmacao_enviada_em), porque
-- as funções usam now().

\set ON_ERROR_STOP 1
set client_min_messages = warning;

do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role bypassrls; end if;
end $$;
create schema if not exists cron;
create table if not exists cron.job (jobid serial, jobname text, schedule text, command text);
create or replace function cron.schedule(n text, s text, c text) returns int language sql as $$ insert into cron.job (jobname, schedule, command) values (n, s, c) returning jobid $$;
create or replace function cron.unschedule(id int) returns bool language sql as $$ delete from cron.job where jobid = id returning true $$;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

\ir ../migrations/20261202120000_lista_espera.sql
-- Uma linha "antiga" (de antes da confirmação), para conferir que vira pendente de 2 dias.
insert into public.lista_espera (email, aceite_versao) values ('antiga@exemplo.com', '2026-12-02');
\ir ../migrations/20261205120000_lista_espera_confirmacao.sql
\ir ../migrations/20261205120000_lista_espera_confirmacao.sql

-- Chave de limite fictícia (64 hex) por cenário.
create or replace function pg_temp.chave(n int) returns text language sql as $$ select lpad(to_hex(n), 64, '0') $$;
create or replace function pg_temp.inscrever(p_email text, n int) returns jsonb language sql as $$
  select public.lista_espera_inscrever(p_email, '2026-12-05', 'site', pg_temp.chave(n))
$$;

-- 0. Linha antiga virou pendente com prazo curto ------------------------------------------
do $$ begin
  assert (select apagar_em <= now() + interval '2 days' and confirmado_em is null from public.lista_espera where email = 'antiga@exemplo.com'), 'linha antiga não encurtou';
end $$;

-- 1. Privilégio mínimo -------------------------------------------------------------------
do $$
declare papel text;
begin
  foreach papel in array array['anon', 'authenticated'] loop
    assert not has_function_privilege(papel, 'public.lista_espera_inscrever(text, text, text, text, integer, integer, integer, interval, interval)', 'execute'), papel || ' inscreve';
    assert not has_function_privilege(papel, 'public.lista_espera_confirmar(uuid)', 'execute'), papel || ' confirma';
    assert not has_function_privilege(papel, 'public.lista_espera_envio_falhou(uuid)', 'execute'), papel || ' envio_falhou';
    assert not has_function_privilege(papel, 'public.lista_espera_para_aviso(timestamptz)', 'execute'), papel || ' lista elegíveis';
    assert not has_table_privilege(papel, 'public.lista_espera', 'select'), papel || ' lê a tabela';
  end loop;
  assert has_function_privilege('service_role', 'public.lista_espera_confirmar(uuid)', 'execute');
  assert has_function_privilege('service_role', 'public.lista_espera_envio_falhou(uuid)', 'execute');
  assert not exists (select 1 from pg_proc where proname = 'lista_espera_inscrever' and prorettype = 'text'::regtype), 'sobrou a versão antiga (text)';
end $$;

-- 2. Nova inscrição: pendente, 'enviar', vence em 2 dias e não é elegível ao aviso ----------
do $$
declare r jsonb; v public.lista_espera;
begin
  r := pg_temp.inscrever('  Fulano@Exemplo.com ', 1);
  assert r->>'resultado' = 'enviar', 'nova: ' || r::text;
  select * into v from public.lista_espera where email = 'fulano@exemplo.com';
  assert v.id = (r->>'id')::uuid, 'id devolvido';
  assert v.confirmado_em is null and v.confirmacao_enviada_em is not null;
  assert v.apagar_em between now() + interval '47 hours' and now() + interval '49 hours', 'pendente vence em 2 dias';
  assert not exists (select 1 from public.lista_espera_para_aviso() where email = 'fulano@exemplo.com'), 'pendente não recebe aviso';
  assert public.lista_espera_marcar_avisado(array[v.id]) = 0, 'pendente não pode ser marcada';
end $$;

-- 3. Reenvio: antes de 15 min = 'nada'; depois = 'enviar' de novo (mesmo id) -----------------
do $$
declare r jsonb;
begin
  r := pg_temp.inscrever('fulano@exemplo.com', 2);
  assert r->>'resultado' = 'nada', 'reenvio cedo: ' || r::text;
  update public.lista_espera set confirmacao_enviada_em = now() - interval '16 minutes' where email = 'fulano@exemplo.com';
  r := pg_temp.inscrever('fulano@exemplo.com', 3);
  assert r->>'resultado' = 'enviar', 'reenvio depois de 15 min: ' || r::text;
  assert (r->>'id')::uuid = (select id from public.lista_espera where email = 'fulano@exemplo.com'), 'mesmo id';
  assert (select count(*) from public.lista_espera where email = 'fulano@exemplo.com') = 1;
end $$;

-- 4. Envio falhou: libera reenvio na hora -----------------------------------------------------
do $$
declare v_id uuid; r jsonb;
begin
  select id into v_id from public.lista_espera where email = 'fulano@exemplo.com';
  perform public.lista_espera_envio_falhou(v_id);
  r := pg_temp.inscrever('fulano@exemplo.com', 4);
  assert r->>'resultado' = 'enviar', 'depois da falha: ' || r::text;
end $$;

-- 5. Confirmar: 'confirmada', prazo de 6 meses, elegível; 2ª vez 'ja_confirmada' ---------------
do $$
declare v_id uuid; v public.lista_espera;
begin
  select id into v_id from public.lista_espera where email = 'fulano@exemplo.com';
  assert public.lista_espera_confirmar(v_id) = 'confirmada';
  select * into v from public.lista_espera where id = v_id;
  assert v.confirmado_em is not null;
  assert v.apagar_em between now() + interval '6 months' - interval '1 minute' and now() + interval '6 months' + interval '1 minute', '6 meses da confirmação';
  assert public.lista_espera_confirmar(v_id) = 'ja_confirmada';
  assert exists (select 1 from public.lista_espera_para_aviso() where id = v_id), 'confirmada é elegível';
  assert public.lista_espera_confirmar(gen_random_uuid()) = 'nao_encontrada';
end $$;

-- 6. Confirmada que se inscreve de novo: 'nada', nada muda (nenhum e-mail novo) ----------------
do $$
declare antes public.lista_espera; depois public.lista_espera; r jsonb;
begin
  select * into antes from public.lista_espera where email = 'fulano@exemplo.com';
  update public.lista_espera set confirmacao_enviada_em = now() - interval '1 day' where id = antes.id;
  r := pg_temp.inscrever('fulano@exemplo.com', 5);
  assert r->>'resultado' = 'nada', 'confirmada: ' || r::text;
  select * into depois from public.lista_espera where id = antes.id;
  assert depois.confirmado_em = antes.confirmado_em and depois.apagar_em = antes.apagar_em;
end $$;

-- 7. Pendente vencida: link não confirma; nova inscrição recomeça; limpeza apaga ---------------
do $$
declare v_id uuid; r jsonb;
begin
  r := pg_temp.inscrever('beltrano@exemplo.com', 6);
  v_id := (r->>'id')::uuid;
  update public.lista_espera set apagar_em = now() - interval '1 second' where id = v_id;
  assert public.lista_espera_confirmar(v_id) = 'nao_encontrada', 'pendente vencida não confirma';
  r := pg_temp.inscrever('beltrano@exemplo.com', 7);
  assert r->>'resultado' = 'enviar', 'vencida recomeça: ' || r::text;
  update public.lista_espera set apagar_em = now() - interval '1 second' where id = v_id;
  perform public.lista_espera_limpar();
  assert not exists (select 1 from public.lista_espera where id = v_id), 'limpeza apaga pendente vencida';
end $$;

-- 8. Confirmada vencida (6 meses) que volta: vira pendente, sem aviso antigo ------------------
do $$
declare v_id uuid; r jsonb; v public.lista_espera;
begin
  select id into v_id from public.lista_espera where email = 'fulano@exemplo.com';
  perform public.lista_espera_marcar_avisado(array[v_id]);
  update public.lista_espera set apagar_em = now() - interval '1 second' where id = v_id;
  assert not exists (select 1 from public.lista_espera_para_aviso() where id = v_id);
  r := pg_temp.inscrever('fulano@exemplo.com', 8);
  assert r->>'resultado' = 'enviar';
  select * into v from public.lista_espera where id = v_id;
  assert v.confirmado_em is null and v.avisado_em is null, 'recomeça pendente e sem aviso';
end $$;

-- 9. Saída por token continua valendo para pendente ------------------------------------------
do $$
declare v_id uuid;
begin
  select id into v_id from public.lista_espera where email = 'fulano@exemplo.com';
  assert public.lista_espera_sair(v_id);
  assert public.lista_espera_confirmar(v_id) = 'nao_encontrada', 'quem saiu não volta pelo link';
end $$;

-- 10. Limite por chave continua; teto diário de envios desfaz a gravação ---------------------
do $$
declare r jsonb; i int;
begin
  for i in 1..5 loop
    r := pg_temp.inscrever('limite' || i || '@exemplo.com', 100);
    assert r->>'resultado' = 'enviar';
  end loop;
  r := pg_temp.inscrever('limite6@exemplo.com', 100);
  assert r->>'resultado' = 'limite', '6ª da mesma chave';
  assert not exists (select 1 from public.lista_espera where email = 'limite6@exemplo.com');

  -- Teto de envios: começa a contagem do zero e usa teto 2.
  delete from public.lista_espera_limite where chave = public.lista_espera_chave_global('envio');
  r := public.lista_espera_inscrever('teto1@exemplo.com', '2026-12-05', 'site', pg_temp.chave(201), 5, 300, 2);
  assert r->>'resultado' = 'enviar';
  r := public.lista_espera_inscrever('teto2@exemplo.com', '2026-12-05', 'site', pg_temp.chave(202), 5, 300, 2);
  assert r->>'resultado' = 'enviar';
  r := public.lista_espera_inscrever('teto3@exemplo.com', '2026-12-05', 'site', pg_temp.chave(203), 5, 300, 2);
  assert r->>'resultado' = 'limite_envio', 'teto: ' || r::text;
  assert not exists (select 1 from public.lista_espera where email = 'teto3@exemplo.com'), 'teto desfaz a gravação';
  -- 'nada' não gasta envio
  r := public.lista_espera_inscrever('teto1@exemplo.com', '2026-12-05', 'site', pg_temp.chave(204), 5, 300, 2);
  assert r->>'resultado' = 'nada';
end $$;

\echo 'OK: confirmação da lista de espera (T54) passou em todos os cenários.'
