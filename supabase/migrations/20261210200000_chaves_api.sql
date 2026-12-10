-- T68 · Portal para desenvolvedores: chaves de API e métricas de uso.
--
-- A API pública (/api/v1) continua funcionando SEM chave, com o limite por IP de sempre.
-- Quem cria uma chave na conta (Minha conta > Desenvolvedor) ganha:
--   - limite 10 vezes maior, contado por chave (não por IP);
--   - métricas de uso por dia e por rota (quantos pedidos, quantos com erro).
--
-- O que fica guardado (LGPD, item "chaves-api" em site/src/lib/privacidade.ts):
--   - chaves_api: nome que a pessoa deu, o começo visível da chave (prefixo) e o RESUMO
--     (sha-256) da chave. A chave inteira só aparece uma vez, na hora de criar; nem o site
--     consegue ler de volta.
--   - uso_api_diario: contagem por dia e por rota. Nada do conteúdo dos pedidos, nem IP.
--     Apagado depois de 13 meses (limpeza diária).
-- Só o servidor do site (chave secreta) cria, revoga e conta. A pessoa lê as próprias linhas.
-- Token de assistente de IA (T67) não lê nada daqui.

-- 1. Chaves ----------------------------------------------------------------------------------
create table if not exists public.chaves_api (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  prefixo text not null check (prefixo ~ '^cr_[A-Za-z0-9_-]{6}$'),
  hash text not null unique check (hash ~ '^[0-9a-f]{64}$'),
  criada_em timestamptz not null default now(),
  ultimo_uso_em timestamptz,
  revogada_em timestamptz
);

create index if not exists chaves_api_usuario on public.chaves_api (usuario_id);

alter table public.chaves_api enable row level security;

drop policy if exists ler_as_proprias_chaves on public.chaves_api;
create policy ler_as_proprias_chaves on public.chaves_api
  for select to authenticated
  using (usuario_id = (select auth.uid()) and not public.e_assistente_de_ia());
-- Sem regra de insert/update/delete: só o servidor (service_role) grava.

revoke insert, update, delete on public.chaves_api from anon, authenticated;

comment on table public.chaves_api is 'T68: chaves da API pública. Guarda só o sha-256 da chave. Criadas e revogadas pelo servidor do site.';

-- Até 5 chaves ativas por conta.
create or replace function public.limitar_chaves_api()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.chaves_api c where c.usuario_id = new.usuario_id and c.revogada_em is null) >= 5 then
    raise exception 'Limite de 5 chaves ativas por conta. Revogue uma antes de criar outra.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.limitar_chaves_api() from public, anon, authenticated;

drop trigger if exists limitar_chaves_api on public.chaves_api;
create trigger limitar_chaves_api before insert on public.chaves_api
  for each row execute function public.limitar_chaves_api();

-- 2. Uso por dia -----------------------------------------------------------------------------
create table if not exists public.uso_api_diario (
  chave_id uuid not null references public.chaves_api(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  rota text not null check (rota ~ '^[a-z_]{3,40}$'),
  pedidos integer not null default 0 check (pedidos >= 0),
  erros integer not null default 0 check (erros >= 0),
  primary key (chave_id, dia, rota)
);

create index if not exists uso_api_diario_usuario on public.uso_api_diario (usuario_id, dia);

alter table public.uso_api_diario enable row level security;

drop policy if exists ler_o_proprio_uso on public.uso_api_diario;
create policy ler_o_proprio_uso on public.uso_api_diario
  for select to authenticated
  using (usuario_id = (select auth.uid()) and not public.e_assistente_de_ia());

revoke insert, update, delete on public.uso_api_diario from anon, authenticated;

comment on table public.uso_api_diario is 'T68: quantos pedidos cada chave fez por dia e rota. Sem conteúdo nem IP. 13 meses.';

-- Conta um pedido (chamada pelo servidor depois de responder).
create or replace function public.contar_uso_api(p_chave uuid, p_rota text, p_ok boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  dono uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select c.usuario_id into dono from public.chaves_api c where c.id = p_chave and c.revogada_em is null;
  if dono is null then
    return;
  end if;
  insert into public.uso_api_diario as u (chave_id, usuario_id, dia, rota, pedidos, erros)
  values (p_chave, dono, hoje, p_rota, 1, case when p_ok then 0 else 1 end)
  on conflict (chave_id, dia, rota) do update
    set pedidos = u.pedidos + 1, erros = u.erros + case when p_ok then 0 else 1 end;
  update public.chaves_api set ultimo_uso_em = now()
  where id = p_chave and (ultimo_uso_em is null or ultimo_uso_em < now() - interval '1 minute');
end;
$$;

revoke all on function public.contar_uso_api(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.contar_uso_api(uuid, text, boolean) to service_role;

comment on function public.contar_uso_api(uuid, text, boolean) is 'T68: soma 1 pedido (e 1 erro se falhou) no uso do dia da chave. Só o servidor do site.';

-- 3. Limpeza: uso com mais de 13 meses ----------------------------------------------------------
create or replace function public.limpar_uso_api()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.uso_api_diario where dia < (now() - interval '13 months')::date;
$$;

revoke all on function public.limpar_uso_api() from public, anon, authenticated;

do $$
begin
  perform cron.unschedule('limpar_uso_api');
exception when others then
  null;
end;
$$;
select cron.schedule('limpar_uso_api', '40 4 * * *', $$select public.limpar_uso_api();$$);
