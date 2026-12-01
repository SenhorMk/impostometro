-- Registro de atividades (trilha de auditoria), 01/12/2026, T48. Rodar UMA vez no SQL Editor.
-- Pode rodar de novo sem estragar nada (tudo é "create ... if not exists", "create or replace"
-- ou "drop ... if exists"). Explicação completa e consultas prontas em docs/auditoria.md.
--
-- O que faz: guarda QUEM fez O QUÊ e QUANDO nas ações importantes do site, numa tabela que
-- ninguém de fora consegue alterar ou apagar (nem a própria pessoa):
--   - login (com tipo de aparelho, navegador e IP mascarado), saída, conta criada, e-mail
--     confirmado, senha criada/trocada, troca de e-mail pedida e concluída, pedido de senha nova;
--   - termos aceitos, empresa salva/alterada/apagada, cálculo salvo/anotado/apagado;
--   - mudanças da assinatura (pedido, pagamento, atraso, cancelamento...);
--   - "baixar meus dados";
--   - pelo servidor do site: importação de notas e bloqueios (limite de pedidos, acesso negado,
--     aviso falso do Asaas).
--
-- LGPD (docs/lgpd.md): só o necessário. Nada de e-mail, CPF, CNPJ, valores ou senha no registro.
-- IP guardado MASCARADO (IPv4 sem o último número: 189.40.12.0/24; IPv6 só o começo, /48).
-- Navegador vira só "Chrome / Android". Prazo: 6 meses, com limpeza diária automática (o mesmo
-- prazo do Marco Civil da Internet, art. 15, para registros de acesso). Apagar a conta apaga os
-- registros dela (on delete cascade). A pessoa vê os próprios registros em Minha conta e eles
-- entram no "Baixar meus dados".

-- 1. Tabela ------------------------------------------------------------------------------
create table if not exists public.registro_atividades (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  usuario_id uuid references auth.users (id) on delete cascade,
  tipo text not null check (tipo ~ '^[a-z_]{3,40}$'),
  origem text not null default 'conta' check (origem in ('conta', 'servidor', 'asaas')),
  resultado text not null default 'ok' check (resultado in ('ok', 'negado', 'erro')),
  detalhe jsonb not null default '{}'::jsonb check (octet_length(detalhe::text) <= 2000),
  ip text check (ip is null or char_length(ip) <= 64)
);

create index if not exists registro_atividades_usuario_idx on public.registro_atividades (usuario_id, criado_em desc);
create index if not exists registro_atividades_data_idx on public.registro_atividades (criado_em);
create index if not exists registro_atividades_tipo_idx on public.registro_atividades (tipo, criado_em desc);

alter table public.registro_atividades enable row level security;
revoke all on public.registro_atividades from public, anon, authenticated;
grant select on public.registro_atividades to authenticated; -- só ler; gravar só pelas funções abaixo
grant all on public.registro_atividades to service_role;

drop policy if exists ler_as_proprias_atividades on public.registro_atividades;
create policy ler_as_proprias_atividades on public.registro_atividades
  for select to authenticated
  using (usuario_id = (select auth.uid()));

-- 2. Ajudantes ---------------------------------------------------------------------------
-- IP mascarado: IPv4 /24 e IPv6 /48. Texto inválido vira null.
create or replace function public.mascarar_ip(endereco text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  e inet;
begin
  if endereco is null or endereco = '' then return null; end if;
  e := endereco::inet;
  return host(network(set_masklen(e, case when family(e) = 4 then 24 else 48 end))) || case when family(e) = 4 then '/24' else '/48' end;
exception when others then
  return null;
end;
$$;

-- "Mozilla/5.0 (Linux; Android 14...) Chrome/131..." vira {"aparelho":"celular","sistema":"Android","navegador":"Chrome"}.
create or replace function public.resumir_navegador(ua text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'aparelho', case when ua is null or ua = '' then 'desconhecido'
                     when ua ~* '(iphone|android.*mobile|mobile|ipod)' then 'celular'
                     when ua ~* '(ipad|tablet|android)' then 'tablet'
                     else 'computador' end,
    'sistema', case when ua ~* 'android' then 'Android'
                    when ua ~* '(iphone|ipad|ipod)' then 'iOS'
                    when ua ~* 'windows' then 'Windows'
                    when ua ~* 'mac os' then 'macOS'
                    when ua ~* 'cros' then 'ChromeOS'
                    when ua ~* 'linux' then 'Linux'
                    else 'outro' end,
    'navegador', case when ua ~* 'edg/' then 'Edge'
                      when ua ~* '(opr/|opera)' then 'Opera'
                      when ua ~* 'samsungbrowser' then 'Samsung Internet'
                      when ua ~* '(chrome|crios)/' then 'Chrome'
                      when ua ~* '(firefox|fxios)/' then 'Firefox'
                      when ua ~* 'safari/' then 'Safari'
                      else 'outro' end
  );
$$;

-- Grava um registro. Nunca falha para quem chamou (se der erro, só não grava).
-- Teto contra enchimento: 500 registros por conta por dia e 5.000 sem conta por dia.
create or replace function public.registrar_atividade(
  usuario uuid,
  tipo text,
  detalhe jsonb default '{}'::jsonb,
  ip text default null,
  resultado text default 'ok',
  origem text default 'conta'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if registrar_atividade.usuario is not null then
    if not exists (select 1 from auth.users u where u.id = registrar_atividade.usuario) then return; end if; -- conta sendo apagada
    if (select count(*) from public.registro_atividades r
         where r.usuario_id = registrar_atividade.usuario and r.criado_em >= date_trunc('day', now())) >= 500 then return; end if;
  elsif (select count(*) from public.registro_atividades r
          where r.usuario_id is null and r.criado_em >= date_trunc('day', now())) >= 5000 then
    return;
  end if;
  insert into public.registro_atividades (usuario_id, tipo, origem, resultado, detalhe, ip)
  values (registrar_atividade.usuario, registrar_atividade.tipo, coalesce(registrar_atividade.origem, 'conta'),
          coalesce(registrar_atividade.resultado, 'ok'), coalesce(registrar_atividade.detalhe, '{}'::jsonb),
          public.mascarar_ip(registrar_atividade.ip));
exception when others then
  return;
end;
$$;

revoke all on function public.mascarar_ip(text) from public, anon, authenticated;
revoke all on function public.resumir_navegador(text) from public, anon, authenticated;
revoke all on function public.registrar_atividade(uuid, text, jsonb, text, text, text) from public, anon, authenticated;
grant execute on function public.registrar_atividade(uuid, text, jsonb, text, text, text) to service_role; -- o servidor do site

-- 3. Login, saída e mudanças na conta (tabelas do Supabase Auth) --------------------------
create or replace function public.auditar_sessoes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.registrar_atividade(new.user_id, 'login',
      public.resumir_navegador(new.user_agent) || jsonb_build_object('nivel', new.aal::text), new.ip::text);
  elsif tg_op = 'DELETE' then
    perform public.registrar_atividade(old.user_id, 'sessao_encerrada', '{}'::jsonb, null);
  end if;
  return null;
exception when others then
  return null;
end;
$$;

drop trigger if exists auditar_sessoes on auth.sessions;
create trigger auditar_sessoes
  after insert or delete on auth.sessions
  for each row execute function public.auditar_sessoes();

create or replace function public.auditar_usuarios()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.registrar_atividade(new.id, 'conta_criada', jsonb_build_object('forma', coalesce(new.raw_app_meta_data ->> 'provider', 'email')));
    return null;
  end if;
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    perform public.registrar_atividade(new.id, 'email_confirmado');
  end if;
  if new.encrypted_password is distinct from old.encrypted_password and coalesce(new.encrypted_password, '') <> '' then
    perform public.registrar_atividade(new.id, case when coalesce(old.encrypted_password, '') = '' then 'senha_criada' else 'senha_trocada' end);
  end if;
  if coalesce(new.email_change, '') <> '' and new.email_change is distinct from old.email_change then
    perform public.registrar_atividade(new.id, 'troca_email_pedida');
  end if;
  if new.email is distinct from old.email then
    perform public.registrar_atividade(new.id, 'email_trocado');
  end if;
  if new.recovery_sent_at is not null and new.recovery_sent_at is distinct from old.recovery_sent_at then
    perform public.registrar_atividade(new.id, 'senha_nova_pedida');
  end if;
  return null;
exception when others then
  return null;
end;
$$;

drop trigger if exists auditar_usuarios on auth.users;
create trigger auditar_usuarios
  after insert or update on auth.users
  for each row execute function public.auditar_usuarios();

-- 4. Ações nas tabelas do site ------------------------------------------------------------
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
      perform public.registrar_atividade(new.usuario_id, 'empresa_salva', jsonb_build_object('regime', new.regime, 'uf', new.uf, 'com_cnpj', new.cnpj is not null));
    elsif tg_op = 'UPDATE' then
      -- só os NOMES dos campos que mudaram, nunca os valores (CNPJ e razão social são dados da empresa)
      select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb) into campos
        from jsonb_each(to_jsonb(new)) n
        join jsonb_each(to_jsonb(old)) o on o.key = n.key
       where n.value is distinct from o.value and n.key not in ('atualizado_em', 'usuario_id');
      if jsonb_array_length(campos) > 0 then
        perform public.registrar_atividade(new.usuario_id, 'empresa_alterada', jsonb_build_object('campos', campos));
      end if;
    else
      perform public.registrar_atividade(old.usuario_id, 'empresa_apagada');
    end if;
  elsif tg_table_name = 'calculos' then
    if tg_op = 'INSERT' then
      perform public.registrar_atividade(new.usuario_id, 'calculo_salvo', jsonb_build_object('calculo', new.id, 'origem', new.origem, 'itens', new.itens_calculados));
    elsif tg_op = 'UPDATE' then
      if new.anotacao is distinct from old.anotacao then
        perform public.registrar_atividade(new.usuario_id, 'calculo_anotado', jsonb_build_object('calculo', new.id));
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

drop trigger if exists auditar_empresas on public.empresas;
create trigger auditar_empresas after insert or update or delete on public.empresas
  for each row execute function public.auditar_tabelas();
drop trigger if exists auditar_calculos on public.calculos;
create trigger auditar_calculos after insert or update or delete on public.calculos
  for each row execute function public.auditar_tabelas();
drop trigger if exists auditar_aceites on public.aceites_termos;
create trigger auditar_aceites after insert on public.aceites_termos
  for each row execute function public.auditar_tabelas();
drop trigger if exists auditar_assinaturas on public.assinaturas;
create trigger auditar_assinaturas after insert or update on public.assinaturas
  for each row execute function public.auditar_tabelas();

revoke all on function public.auditar_sessoes() from public, anon, authenticated;
revoke all on function public.auditar_usuarios() from public, anon, authenticated;
revoke all on function public.auditar_tabelas() from public, anon, authenticated;

-- 5. "Baixar meus dados" também fica registrado -------------------------------------------
create or replace function public.registrar_dados_baixados()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sem login' using errcode = '42501';
  end if;
  perform public.registrar_lgpd('dados_baixados');
  perform public.registrar_atividade(auth.uid(), 'dados_baixados');
end;
$$;

revoke all on function public.registrar_dados_baixados() from public, anon;
grant execute on function public.registrar_dados_baixados() to authenticated;

-- 6. Prazo: 6 meses, limpeza todo dia às 03h37 (UTC) -------------------------------------
do $$
begin
  perform cron.unschedule('limpar_registro_atividades');
exception when others then
  null;
end;
$$;
select cron.schedule('limpar_registro_atividades', '37 3 * * *',
  $$delete from public.registro_atividades where criado_em < now() - interval '6 months';$$);

comment on table public.registro_atividades is 'T48: trilha de auditoria (quem fez o quê e quando). Só leitura para a própria pessoa; gravada por gatilhos e pelo servidor. IP mascarado, 6 meses.';
comment on function public.registrar_atividade(uuid, text, jsonb, text, text, text) is 'T48: grava um registro de atividade (nunca falha). Só o banco e o servidor do site chamam.';
