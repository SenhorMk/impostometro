-- T62: várias empresas na mesma conta (06/12/2026). Rodar UMA vez no SQL Editor do Supabase,
-- DEPOIS que o site novo (PR do T62) estiver no ar. Pode rodar de novo sem estragar nada.
-- Explicação completa em docs/tickets/T62-varias-empresas-por-conta.md e docs/banco.md.
--
-- O que muda:
--  1. empresas: cada empresa ganha um "id" próprio (antes a chave era a conta, então só cabia uma)
--     e um "apelido" curto para a troca rápida ("Padaria do João"). A empresa que já existe vira
--     a primeira da lista, com o apelido = razão social (ou "Minha empresa").
--  2. Teto técnico de empresas por conta (anti-abuso, 50). O limite por PLANO é decisão do Mateus
--     (Decisão do T62) e muda só a função limite_empresas_por_conta().
--  3. O mesmo CNPJ não entra duas vezes na mesma conta.
--  4. calculos: cada cálculo guardado aponta para a empresa a que pertence (empresa_id).
--     A chave estrangeira é (empresa_id, usuario_id): o banco recusa apontar para empresa de
--     OUTRA conta, mesmo que alguém descubra o id. Os cálculos que já existem vão para a única
--     empresa da conta. Apagar uma empresa apaga os cálculos dela (o site avisa antes).
--  5. A pessoa pode mudar um cálculo de empresa (só a coluna empresa_id e a anotação mudam;
--     números e versões continuam imutáveis).
--  6. Registro de atividades: empresa criada/alterada/apagada leva o id da empresa; mudar um
--     cálculo de empresa vira "calculo_movido". Continua sem CNPJ, nome ou valores.
--
-- LGPD: nenhum dado novo além do apelido (texto que a própria pessoa escolhe). Tudo continua com
-- RLS por conta, apaga junto com a conta (on delete cascade) e entra no "Baixar meus dados".

begin;

-- 1. Empresas com id próprio ---------------------------------------------------------------
do $$
declare primeira_vez boolean;
begin
  select not exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'empresas' and column_name = 'id') into primeira_vez;
  alter table public.empresas
    add column if not exists id uuid not null default gen_random_uuid(),
    add column if not exists apelido text not null default 'Minha empresa',
    add column if not exists criado_em timestamptz not null default now();
  if primeira_vez then
    update public.empresas set apelido = left(btrim(razao_social), 60)
      where razao_social is not null and btrim(razao_social) <> '';
  end if;
end $$;

alter table public.empresas alter column usuario_id set default auth.uid();

alter table public.empresas drop constraint if exists empresas_apelido_ok;
alter table public.empresas add constraint empresas_apelido_ok
  check (char_length(btrim(apelido)) between 1 and 60);

-- A chave deixa de ser a conta (uma por conta) e passa a ser o id da empresa.
do $$
begin
  if exists (
    select 1 from pg_constraint
     where conrelid = 'public.empresas'::regclass and conname = 'empresas_pkey'
       and pg_get_constraintdef(oid) = 'PRIMARY KEY (usuario_id)'
  ) then
    alter table public.empresas drop constraint empresas_pkey;
    alter table public.empresas add constraint empresas_pkey primary key (id);
  end if;
  -- Par (id, dono): é o que a chave estrangeira do histórico usa para nunca cruzar contas.
  if not exists (select 1 from pg_constraint where conrelid = 'public.empresas'::regclass and conname = 'empresas_id_usuario_key') then
    alter table public.empresas add constraint empresas_id_usuario_key unique (id, usuario_id);
  end if;
end $$;

create index if not exists empresas_usuario_idx on public.empresas (usuario_id, criado_em);
create unique index if not exists empresas_cnpj_por_conta on public.empresas (usuario_id, cnpj) where cnpj is not null;

-- Quem está logado escolhe só os dados da empresa. id, dono e data de criação são do banco.
revoke update on public.empresas from authenticated;
grant update (apelido, uf, municipio, regime, cnpj, razao_social, atualizado_em) on public.empresas to authenticated;

create or replace function public.empresas_valores_do_servidor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Quem está logado só cria empresa para a própria conta (antes até das regras de RLS e do teto).
  if auth.uid() is not null then
    new.usuario_id := auth.uid();
  end if;
  new.id := gen_random_uuid();
  new.criado_em := now();
  new.atualizado_em := now();
  return new;
end;
$$;
revoke all on function public.empresas_valores_do_servidor() from public, anon, authenticated;

drop trigger if exists empresas_valores_do_servidor on public.empresas;
create trigger empresas_valores_do_servidor
  before insert on public.empresas
  for each row execute function public.empresas_valores_do_servidor();

-- 2. Teto de empresas por conta ------------------------------------------------------------
-- Decisão do T62: o limite por plano é do Mateus. Hoje vale só o teto técnico (anti-abuso).
create or replace function public.limite_empresas_por_conta()
returns integer
language sql
immutable
set search_path = ''
as $$ select 50 $$;
revoke all on function public.limite_empresas_por_conta() from public, anon;
grant execute on function public.limite_empresas_por_conta() to authenticated, service_role;

create or replace function public.limitar_empresas_por_conta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Um gravando por vez para a mesma conta (dois pedidos juntos não furam o teto).
  perform pg_advisory_xact_lock(hashtextextended('empresas:' || new.usuario_id::text, 0));
  if (select count(*) from public.empresas where usuario_id = new.usuario_id) >= public.limite_empresas_por_conta() then
    raise exception 'A conta chegou a % empresas. Apague uma que não usa mais para cadastrar outra.', public.limite_empresas_por_conta()
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function public.limitar_empresas_por_conta() from public, anon, authenticated;

-- Os gatilhos "before" rodam em ordem alfabética: empresas_valores... antes de limitar_...
drop trigger if exists limitar_empresas_por_conta on public.empresas;
create trigger limitar_empresas_por_conta
  before insert on public.empresas
  for each row execute function public.limitar_empresas_por_conta();

-- 4. Histórico separado por empresa --------------------------------------------------------
-- O preenchimento dos dados antigos ocorre só ao criar a coluna. Reexecutar a migração
-- nunca deve reatribuir cálculos que a pessoa moveu explicitamente para "sem empresa".
do $$
begin
  if not exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'calculos' and column_name = 'empresa_id') then
    alter table public.calculos add column empresa_id uuid;
    update public.calculos c set empresa_id = e.id from public.empresas e
      where e.usuario_id = c.usuario_id
        and (select count(*) from public.empresas x where x.usuario_id = c.usuario_id) = 1;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.calculos'::regclass and conname = 'calculos_empresa_da_mesma_conta') then
    alter table public.calculos add constraint calculos_empresa_da_mesma_conta
      foreign key (empresa_id, usuario_id) references public.empresas (id, usuario_id) on delete cascade;
  end if;
end $$;

create index if not exists calculos_usuario_empresa_idx on public.calculos (usuario_id, empresa_id, criado_em desc);

-- 5. Mudar um cálculo de empresa (e anotar, que já existia). A política de update continua
-- "só as próprias linhas"; a chave estrangeira garante que a empresa de destino é da mesma conta.
revoke update on public.calculos from authenticated;
grant update (anotacao, empresa_id) on public.calculos to authenticated;

-- 6. Registro de atividades ---------------------------------------------------------------
-- Mesma função do T48 (20261201220000), com o id da empresa e o "calculo_movido".
create or replace function public.auditar_tabelas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  campos jsonb;
begin
  if tg_table_name = 'empresas' then
    if tg_op = 'INSERT' then
      perform public.registrar_atividade(new.usuario_id, 'empresa_salva',
        jsonb_build_object('empresa', new.id, 'regime', new.regime, 'uf', new.uf, 'com_cnpj', new.cnpj is not null));
    elsif tg_op = 'UPDATE' then
      -- só os NOMES dos campos que mudaram, nunca os valores (CNPJ, razão social e apelido são dados da empresa)
      select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb) into campos
        from jsonb_each(to_jsonb(new)) n
        join jsonb_each(to_jsonb(old)) o on o.key = n.key
       where n.value is distinct from o.value and n.key not in ('atualizado_em', 'usuario_id', 'id', 'criado_em');
      if jsonb_array_length(campos) > 0 then
        perform public.registrar_atividade(new.usuario_id, 'empresa_alterada', jsonb_build_object('empresa', new.id, 'campos', campos));
      end if;
    else
      perform public.registrar_atividade(old.usuario_id, 'empresa_apagada', jsonb_build_object('empresa', old.id));
    end if;
  elsif tg_table_name = 'calculos' then
    if tg_op = 'INSERT' then
      perform public.registrar_atividade(new.usuario_id, 'calculo_salvo',
        jsonb_build_object('calculo', new.id, 'origem', new.origem, 'itens', new.itens_calculados, 'empresa', new.empresa_id));
    elsif tg_op = 'UPDATE' then
      if new.anotacao is distinct from old.anotacao then
        perform public.registrar_atividade(new.usuario_id, 'calculo_anotado', jsonb_build_object('calculo', new.id));
      end if;
      if new.empresa_id is distinct from old.empresa_id then
        perform public.registrar_atividade(new.usuario_id, 'calculo_movido',
          jsonb_build_object('calculo', new.id, 'de', old.empresa_id, 'para', new.empresa_id));
      end if;
    else
      perform public.registrar_atividade(old.usuario_id, 'calculo_apagado', jsonb_build_object('calculo', old.id, 'origem', old.origem));
    end if;
  elsif tg_table_name = 'aceites_termos' then
    perform public.registrar_atividade(new.usuario_id, 'termos_aceitos', jsonb_build_object('versao', new.versao));
  elsif tg_table_name = 'assinaturas' then
    if tg_op = 'INSERT' then
      perform public.registrar_atividade(new.usuario_id, 'assinatura_mudou', jsonb_build_object('de', null, 'para', new.status), null, 'ok', 'servidor');
    elsif new.status is distinct from old.status or new.valido_ate is distinct from old.valido_ate then
      perform public.registrar_atividade(new.usuario_id, 'assinatura_mudou',
        jsonb_build_object('de', old.status, 'para', new.status, 'valido_ate', new.valido_ate), null, 'ok', 'servidor');
    end if;
  end if;
  return null;
exception when others then
  return null;
end;
$$;
revoke all on function public.auditar_tabelas() from public, anon, authenticated;

comment on table public.empresas is 'Empresas de cada conta (T15; várias por conta desde o T62). CNPJ e razão social opcionais. RLS por conta.';
comment on column public.empresas.apelido is 'T62: nome curto que a própria pessoa escolhe para trocar de empresa rápido. Até 60 caracteres.';
comment on column public.calculos.empresa_id is 'T62: empresa do cálculo. FK (empresa_id, usuario_id): nunca aponta para empresa de outra conta. Null = sem empresa.';
comment on function public.limite_empresas_por_conta() is 'T62: teto de empresas por conta. Hoje 50 (anti-abuso). Limite por plano: Decisão do T62.';

commit;
