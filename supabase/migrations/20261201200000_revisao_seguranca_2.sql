-- Segunda revisão de segurança (01/12/2026). Rodar UMA vez no SQL Editor do Supabase.
-- Pode rodar de novo sem estragar nada (tudo é "create or replace" ou "drop ... if exists").
-- Explicação completa em docs/seguranca.md, seção "Revisão de 01/12/2026".
--
-- O que muda:
--  1. Histórico (calculos): a data "criado_em" passa a ser SEMPRE a hora do banco.
--     Antes, quem chamasse o banco direto (sem o site) podia mandar uma data antiga e assim
--     furar o limite de "30 cálculos por minuto" (que conta pela data). Também impede
--     escolher o "id" da linha: o banco sempre sorteia um novo.
--  2. Perfil (perfis): "criado_em" e "termos_aceitos_em" também passam a ser a hora do banco,
--     para ninguém gravar um aceite dos termos com data falsa.
-- Nada muda para quem usa o site normalmente (o site nunca manda essas colunas).

-- 1. Histórico ---------------------------------------------------------------------------
create or replace function public.calculos_valores_do_servidor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := gen_random_uuid();
  new.criado_em := now();
  return new;
end;
$$;

revoke all on function public.calculos_valores_do_servidor() from public, anon, authenticated;

-- Os gatilhos "before" rodam em ordem alfabética: este (calculos_...) roda antes do limite.
drop trigger if exists calculos_valores_do_servidor on public.calculos;
create trigger calculos_valores_do_servidor
  before insert on public.calculos
  for each row execute function public.calculos_valores_do_servidor();

-- 2. Perfil ------------------------------------------------------------------------------
create or replace function public.perfis_datas_do_servidor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.criado_em := now();
  new.termos_aceitos_em := now();
  return new;
end;
$$;

revoke all on function public.perfis_datas_do_servidor() from public, anon, authenticated;

drop trigger if exists perfis_datas_do_servidor on public.perfis;
create trigger perfis_datas_do_servidor
  before insert on public.perfis
  for each row execute function public.perfis_datas_do_servidor();

comment on function public.calculos_valores_do_servidor() is 'Segurança (01/12/2026): id e criado_em do histórico sempre definidos pelo banco.';
comment on function public.perfis_datas_do_servidor() is 'Segurança (01/12/2026): datas do perfil e do aceite sempre definidas pelo banco.';
