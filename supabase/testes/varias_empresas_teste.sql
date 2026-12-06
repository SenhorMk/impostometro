-- Teste local do T62 (várias empresas por conta) e do ISOLAMENTO entre contas e empresas (RLS).
-- NÃO rodar no Supabase de produção. Roda num Postgres 16/17 vazio, sem Supabase: cria os papéis,
-- um "auth" de mentira (auth.users e auth.uid() lido de request.jwt.claim.sub, como no Supabase),
-- aplica as migrações das contas, cria dados no formato ANTIGO (uma empresa por conta), aplica a
-- migração do T62 DUAS vezes e confere as regras. Qualquer falha para o script com erro.
--
--   createdb empresas_teste
--   psql -v ON_ERROR_STOP=1 -d empresas_teste -f supabase/testes/varias_empresas_teste.sql
--   PGDATABASE=empresas_teste supabase/testes/varias_empresas_concorrencia.sh
--
-- "Entrar" como uma conta = set role authenticated + request.jwt.claim.sub = id da conta.

\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- Ambiente parecido com o Supabase ---------------------------------------------------------
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role bypassrls; end if;
end $$;
create extension if not exists pgcrypto;
create schema if not exists cron;
create table if not exists cron.job (jobid serial, jobname text, schedule text, command text);
create or replace function cron.schedule(n text, s text, c text) returns int language sql as $$ insert into cron.job (jobname, schedule, command) values (n, s, c) returning jobid $$;
create or replace function cron.unschedule(id int) returns bool language sql as $$ delete from cron.job where jobid = id returning true $$;
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(), email text, last_sign_in_at timestamptz, created_at timestamptz default now(),
  raw_user_meta_data jsonb, encrypted_password text, email_confirmed_at timestamptz
);
create table if not exists auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, created_at timestamptz default now(), user_agent text, ip inet);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- A migração das buscas sem resultado precisa do pg_cron de verdade; basta a tabela.
create table if not exists public.buscas_sem_resultado (id bigint generated always as identity primary key, termo text, versao_tabela text, data_simulacao date, criado_em timestamptz not null default now());

\ir ../migrations/20261126120000_contas_perfis_e_empresas.sql
\ir ../migrations/20261126140000_assinaturas_asaas.sql
\ir ../migrations/20261126160000_historico_calculos.sql
\ir ../migrations/20261126170000_funil_diario.sql
\ir ../migrations/20261127210000_revisao_seguranca.sql
\ir ../migrations/20261128120000_lgpd.sql
\ir ../migrations/20261130120000_historico_linha_do_tempo.sql
\ir ../migrations/20261201200000_revisao_seguranca_2.sql
\ir ../migrations/20261201220000_registro_atividades.sql

-- Contas: A (contador), B (outra pessoa), C (sem empresa) --------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@exemplo.com'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@exemplo.com'),
  ('cccccccc-0000-0000-0000-000000000000', 'c@exemplo.com');

-- Formato ANTIGO: uma empresa por conta, chave = usuario_id.
insert into public.empresas (usuario_id, uf, municipio, regime, cnpj, razao_social) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'SP', 3550308, 'regular', '11222333000181', 'Padaria do João Ltda'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'RJ', 3304557, 'simples', null, null);

create or replace function pg_temp.novo_calculo(dono uuid, titulo text) returns void language sql as $$
  insert into public.calculos (usuario_id, origem, titulo, base_centavos, cbs_centavos, ibs_centavos, versao_motor, versao_tabela_motor, versao_tabela_aliquotas)
  values (dono, 'manual', titulo, 10000, 1120, 10, 'v', 't', 'a')
$$;
select pg_temp.novo_calculo('aaaaaaaa-0000-0000-0000-000000000000', 'A antigo 1');
select pg_temp.novo_calculo('aaaaaaaa-0000-0000-0000-000000000000', 'A antigo 2');
select pg_temp.novo_calculo('bbbbbbbb-0000-0000-0000-000000000000', 'B antigo');
select pg_temp.novo_calculo('cccccccc-0000-0000-0000-000000000000', 'C antigo sem empresa');

\ir ../migrations/20261206150000_varias_empresas.sql
\ir ../migrations/20261206150000_varias_empresas.sql

-- "Entrar" como uma conta: set_config('request.jwt.claim.sub', id) + set role authenticated.

\set A '''aaaaaaaa-0000-0000-0000-000000000000'''
\set B '''bbbbbbbb-0000-0000-0000-000000000000'''
\set C '''cccccccc-0000-0000-0000-000000000000'''

-- 1. Migração dos dados antigos ----------------------------------------------------------
do $$
declare
  ea uuid;
begin
  assert (select count(*) from public.empresas) = 2, 'empresas duplicadas ao rodar duas vezes';
  select id into ea from public.empresas where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000';
  assert ea is not null, 'empresa antiga sem id';
  assert (select apelido from public.empresas where id = ea) = 'Padaria do João Ltda', 'apelido não veio da razão social';
  assert (select apelido from public.empresas where usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000') = 'Minha empresa', 'apelido padrão';
  assert (select count(*) from public.calculos where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000' and empresa_id = ea) = 2, 'cálculos antigos de A sem empresa';
  assert (select empresa_id from public.calculos where titulo = 'B antigo') = (select id from public.empresas where usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000'), 'cálculo de B';
  assert (select empresa_id from public.calculos where titulo = 'C antigo sem empresa') is null, 'C não tem empresa: cálculo fica sem empresa';
  assert (select pg_get_constraintdef(oid) from pg_constraint where conname = 'empresas_pkey') = 'PRIMARY KEY (id)', 'chave nova';
end $$;

-- 2. Privilégio mínimo -------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['public.empresas', 'public.calculos'] loop
    assert not has_table_privilege('anon', t, 'select'), 'anon lê ' || t;
    assert not has_table_privilege('anon', t, 'insert'), 'anon grava ' || t;
    assert not has_table_privilege('anon', t, 'update'), 'anon altera ' || t;
    assert not has_table_privilege('anon', t, 'delete'), 'anon apaga ' || t;
  end loop;
  -- empresas: só os dados da empresa podem mudar
  assert not has_column_privilege('authenticated', 'public.empresas', 'id', 'update'), 'muda id da empresa';
  assert not has_column_privilege('authenticated', 'public.empresas', 'usuario_id', 'update'), 'muda dono da empresa';
  assert not has_column_privilege('authenticated', 'public.empresas', 'criado_em', 'update'), 'muda criação da empresa';
  assert has_column_privilege('authenticated', 'public.empresas', 'apelido', 'update'), 'não muda apelido';
  -- calculos: só anotação e empresa
  assert has_column_privilege('authenticated', 'public.calculos', 'empresa_id', 'update'), 'não move cálculo';
  assert has_column_privilege('authenticated', 'public.calculos', 'anotacao', 'update'), 'não anota';
  assert not has_column_privilege('authenticated', 'public.calculos', 'cbs_centavos', 'update'), 'altera número';
  assert not has_column_privilege('authenticated', 'public.calculos', 'usuario_id', 'update'), 'muda dono do cálculo';
  assert not has_function_privilege('anon', 'public.limite_empresas_por_conta()', 'execute'), 'anon lê o teto';
  assert not has_function_privilege('authenticated', 'public.limitar_empresas_por_conta()', 'execute'), 'chama o gatilho';
  assert not has_function_privilege('authenticated', 'public.empresas_valores_do_servidor()', 'execute'), 'chama o gatilho';
end $$;

-- 3. Sem login (anon) não vê nada ---------------------------------------------------------
set role anon;
do $$ begin
  begin
    perform 1 from public.empresas;
    assert false, 'anon leu empresas';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.calculos;
    assert false, 'anon leu calculos';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 4. Conta A cria a segunda empresa tentando forjar id e dono ------------------------------
select set_config('request.jwt.claim.sub', :A, false);
set role authenticated;
insert into public.empresas (id, usuario_id, apelido, uf, municipio, regime, cnpj, criado_em)
values ('00000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'Mercado Bom', 'MG', 3106200, 'regular', '11444777000161', '2000-01-01');
do $$ begin
  assert (select count(*) from public.empresas) = 2, 'A deveria ver só as 2 empresas dela';
  assert (select count(*) from public.empresas where usuario_id <> auth.uid()) = 0, 'A vê empresa de outra conta';
  assert not exists (select 1 from public.empresas where id = '00000000-0000-0000-0000-000000000001'), 'id forjado aceito';
  assert (select criado_em from public.empresas where apelido = 'Mercado Bom') > now() - interval '1 minute', 'data forjada aceita';
  assert (select count(*) from public.calculos) = 2, 'A vê cálculos de outra conta';
end $$;
reset role;
do $$ begin
  assert (select usuario_id from public.empresas where apelido = 'Mercado Bom') = 'aaaaaaaa-0000-0000-0000-000000000000', 'empresa nasceu na conta errada';
  assert (select count(*) from public.empresas where usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000') = 1, 'B ganhou empresa de A';
end $$;

-- Ids para os próximos passos (lidos como superusuário, passados por variável)
select id as "EA1" from public.empresas where apelido = 'Padaria do João Ltda' \gset
select id as "EA2" from public.empresas where apelido = 'Mercado Bom' \gset
select id as "EB" from public.empresas where usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000' \gset
select id as "CB" from public.calculos where titulo = 'B antigo' \gset
select id as "CA" from public.calculos where titulo = 'A antigo 1' \gset
-- psql não troca :variáveis dentro de blocos $$; guardamos os ids em configurações da sessão.
select set_config('teste.ea1', :'EA1', false), set_config('teste.ea2', :'EA2', false), set_config('teste.eb', :'EB', false),
       set_config('teste.cb', :'CB', false), set_config('teste.ca', :'CA', false);

-- 5. A tenta mexer na empresa e no histórico de B (sabendo os ids) --------------------------
select set_config('request.jwt.claim.sub', :A, false);
set role authenticated;
do $$ begin
  assert not exists (select 1 from public.empresas where id = current_setting('teste.eb')::uuid), 'A leu empresa de B pelo id';
  assert not exists (select 1 from public.calculos where id = current_setting('teste.cb')::uuid), 'A leu cálculo de B pelo id';
end $$;
update public.empresas set apelido = 'invadida' where id = current_setting('teste.eb')::uuid;
delete from public.empresas where id = current_setting('teste.eb')::uuid;
update public.calculos set anotacao = 'invadido' where id = current_setting('teste.cb')::uuid;
delete from public.calculos where id = current_setting('teste.cb')::uuid;
-- cálculo novo de A apontando para a empresa de B: a chave (empresa_id, usuario_id) recusa
do $$ begin
  begin
    insert into public.calculos (origem, titulo, base_centavos, cbs_centavos, ibs_centavos, versao_motor, versao_tabela_motor, versao_tabela_aliquotas, empresa_id)
    values ('manual', 'golpe', 1, 0, 0, 'v', 't', 'a', current_setting('teste.eb')::uuid);
    assert false, 'cálculo de A gravado na empresa de B';
  exception when foreign_key_violation then null;
  end;
  -- mover cálculo próprio para a empresa de B: recusado
  begin
    update public.calculos set empresa_id = current_setting('teste.eb')::uuid where id = current_setting('teste.ca')::uuid;
    assert false, 'cálculo de A movido para a empresa de B';
  exception when foreign_key_violation then null;
  end;
  -- trocar o dono / o id da própria empresa: sem permissão
  begin
    update public.empresas set usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000' where id = current_setting('teste.ea2')::uuid;
    assert false, 'mudou o dono da empresa';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.empresas set id = gen_random_uuid() where id = current_setting('teste.ea2')::uuid;
    assert false, 'mudou o id da empresa';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.calculos set cbs_centavos = 0 where id = current_setting('teste.ca')::uuid;
    assert false, 'alterou número do cálculo';
  exception when insufficient_privilege then null;
  end;
  -- o mesmo CNPJ duas vezes na mesma conta: recusado
  begin
    insert into public.empresas (apelido, uf, municipio, regime, cnpj) values ('Repetida', 'SP', 3550308, 'regular', '11222333000181');
    assert false, 'CNPJ repetido na mesma conta';
  exception when unique_violation then null;
  end;
end $$;
-- movimentos permitidos: cálculo próprio para outra empresa própria, e cálculo novo na empresa 2
update public.calculos set empresa_id = current_setting('teste.ea2')::uuid where id = current_setting('teste.ca')::uuid;
insert into public.calculos (origem, titulo, base_centavos, cbs_centavos, ibs_centavos, versao_motor, versao_tabela_motor, versao_tabela_aliquotas, empresa_id)
values ('manual', 'A na empresa 2', 5000, 560, 5, 'v', 't', 'a', current_setting('teste.ea2')::uuid);
reset role;
do $$ begin
  assert (select apelido from public.empresas where usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000') = 'Minha empresa', 'A alterou empresa de B';
  assert exists (select 1 from public.calculos where titulo = 'B antigo' and anotacao is null), 'A alterou ou apagou cálculo de B';
  assert (select count(*) from public.calculos where empresa_id = (select id from public.empresas where apelido = 'Mercado Bom')) = 2, 'movimento permitido falhou';
end $$;

-- 6. B pode cadastrar o MESMO CNPJ que A (dois contadores com o mesmo cliente) e não vê A ----
select set_config('request.jwt.claim.sub', :B, false);
set role authenticated;
insert into public.empresas (apelido, uf, municipio, regime, cnpj) values ('Cliente comum', 'SP', 3550308, 'regular', '11222333000181');
do $$ begin
  assert (select count(*) from public.empresas) = 2, 'B deveria ver só as 2 dele';
  assert (select count(*) from public.calculos) = 1, 'B vê cálculos de A';
  assert not exists (select 1 from public.empresas where id = current_setting('teste.ea1')::uuid), 'B leu empresa de A';
end $$;
reset role;

-- 7. Teto de empresas por conta ------------------------------------------------------------
select set_config('request.jwt.claim.sub', :C, false);
set role authenticated;
insert into public.empresas (apelido, uf, municipio, regime)
select 'Cliente ' || g, 'SP', 3550308, 'regular' from generate_series(1, public.limite_empresas_por_conta()) g;
do $$ begin
  begin
    insert into public.empresas (apelido, uf, municipio, regime) values ('Uma a mais', 'SP', 3550308, 'regular');
    assert false, 'passou do teto';
  exception when check_violation then null;
  end;
  assert (select count(*) from public.empresas) = public.limite_empresas_por_conta(), 'contagem do teto';
end $$;
reset role;

-- 8. Apelido inválido ----------------------------------------------------------------------
select set_config('request.jwt.claim.sub', :B, false);
set role authenticated;
do $$ begin
  begin
    insert into public.empresas (apelido, uf, municipio, regime) values ('   ', 'SP', 3550308, 'regular');
    assert false, 'apelido vazio';
  exception when check_violation then null;
  end;
  begin
    insert into public.empresas (apelido, uf, municipio, regime) values (repeat('x', 61), 'SP', 3550308, 'regular');
    assert false, 'apelido longo';
  exception when check_violation then null;
  end;
end $$;
reset role;

-- 9. Apagar uma empresa apaga só os cálculos dela -----------------------------------------
select set_config('request.jwt.claim.sub', :A, false);
set role authenticated;
delete from public.empresas where id = current_setting('teste.ea2')::uuid;
do $$ begin
  assert (select count(*) from public.empresas) = 1, 'empresa não apagou';
  assert (select count(*) from public.calculos) = 1, 'cálculos da empresa apagada continuam (ou foram os da outra)';
  assert (select empresa_id from public.calculos) = current_setting('teste.ea1')::uuid, 'sobrou o cálculo errado';
end $$;
reset role;

-- 10. Registro de atividades: id da empresa, movimento, e nada de CNPJ/nome -----------------
do $$ begin
  assert exists (select 1 from public.registro_atividades where tipo = 'calculo_movido'
                   and usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000'), 'movimento não registrado';
  assert exists (select 1 from public.registro_atividades where tipo = 'empresa_salva' and detalhe ? 'empresa'), 'empresa sem id no registro';
  assert exists (select 1 from public.registro_atividades where tipo = 'empresa_apagada' and detalhe ->> 'empresa' is not null), 'apagada sem id';
  assert not exists (select 1 from public.registro_atividades where detalhe::text ~ '(11222333000181|11444777000161|Padaria|Mercado|Cliente)'), 'dado da empresa no registro';
end $$;

-- 10b. Reexecutar não desfaz escolhas feitas depois da migração -----------------------------
update public.empresas set apelido = 'Minha empresa'
 where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000';
update public.calculos set empresa_id = null
 where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000';
\ir ../migrations/20261206150000_varias_empresas.sql
do $$ begin
  assert (select apelido from public.empresas where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000') = 'Minha empresa', 'reexecução trocou apelido escolhido';
  assert not exists (select 1 from public.calculos where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000' and empresa_id is not null), 'reexecução reatribuiu cálculo sem empresa';
end $$;

-- 11. Apagar a conta apaga tudo dela, e só dela --------------------------------------------
delete from auth.users where id = 'aaaaaaaa-0000-0000-0000-000000000000';
do $$ begin
  assert not exists (select 1 from public.empresas where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000'), 'empresas sobraram';
  assert not exists (select 1 from public.calculos where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000000'), 'cálculos sobraram';
  assert (select count(*) from public.empresas where usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000') = 2, 'apagou empresa de B';
  assert (select count(*) from public.calculos where usuario_id = 'bbbbbbbb-0000-0000-0000-000000000000') = 1, 'apagou cálculo de B';
end $$;

\echo 'varias_empresas_teste: tudo ok'
