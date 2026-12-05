-- Lista de espera com CONFIRMAÇÃO POR E-MAIL (confirmação dupla, "double opt-in"), 05/12/2026.
-- Rodar UMA vez no SQL Editor do Supabase, DEPOIS do 20261202120000_lista_espera.sql.
-- Pode rodar de novo sem estragar nada.
-- Explicação: docs/lgpd.md (seção "Lista de espera") e docs/tickets/T54-lista-de-espera-confirmacao-email.md.
-- Teste local reproduzível: supabase/testes/lista_espera_confirmacao_teste.sql (Postgres 16 puro).
--
-- O que muda:
--  1. Inscrição nova nasce PENDENTE: só vale depois do clique no link do e-mail de confirmação.
--     Pendente que não confirmar some em 2 dias (o link vale 48 horas). Confirmada fica 6 meses
--     contados da confirmação.
--  2. lista_espera_inscrever passa a devolver jsonb {resultado, id}: 'enviar' (o servidor manda o
--     e-mail de confirmação para esse id), 'nada' (já confirmada, ou e-mail mandado há menos de
--     15 minutos), 'limite' (limite por IP ou teto global) ou 'limite_envio' (teto diário de
--     e-mails de confirmação, para não estourar os 100 por dia do Resend grátis, que o login também usa).
--  3. Funções novas: lista_espera_confirmar (clique no link, token conferido pelo servidor) e
--     lista_espera_envio_falhou (o e-mail não saiu: libera um novo envio na hora).
--  4. lista_espera_para_aviso e lista_espera_marcar_avisado só enxergam inscrições CONFIRMADAS.
--
-- Em 05/12/2026 a tabela de produção tinha 0 linhas (formulário ainda sem as variáveis na Vercel).

-- 1. Colunas -------------------------------------------------------------------------------
alter table public.lista_espera add column if not exists confirmado_em timestamptz;
alter table public.lista_espera add column if not exists confirmacao_enviada_em timestamptz;
alter table public.lista_espera alter column apagar_em set default (now() + interval '2 days');

-- Linhas antigas, de antes da confirmação (não havia nenhuma em produção): viram pendentes que
-- vencem em 2 dias. Sem confirmar, nunca recebem o aviso.
update public.lista_espera
set apagar_em = least(apagar_em, now() + interval '2 days')
where confirmado_em is null and apagar_em > now() + interval '2 days';

-- 2. Inscrição -----------------------------------------------------------------------------
-- A versão antiga devolvia text; mudar o tipo de retorno exige apagar antes.
drop function if exists public.lista_espera_inscrever(text, text, text, text, integer, integer, interval);
drop function if exists public.lista_espera_inscrever(text, text, text, text, integer, integer, integer, interval, interval);

create function public.lista_espera_inscrever(
  p_email text,
  p_versao text,
  p_origem text,
  p_chave text,
  p_maximo integer default 5,
  p_maximo_global integer default 300,
  p_maximo_envios_dia integer default 60,
  p_janela interval default interval '1 hour',
  p_intervalo_reenvio interval default interval '15 minutes'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  -- Limites de antes: chave da pessoa (HMAC do IP do dia) e teto global por hora.
  if public.lista_espera_contar(p_chave, p_janela) > p_maximo then
    return jsonb_build_object('resultado', 'limite');
  end if;
  if public.lista_espera_contar(public.lista_espera_chave_global('inscricao'), p_janela) > p_maximo_global then
    return jsonb_build_object('resultado', 'limite');
  end if;

  begin
    -- Grava (ou renova) e decide se um e-mail de confirmação deve sair, num só comando atômico:
    -- - e-mail novo: nasce pendente;
    -- - inscrição vencida (6 meses, ou pendente de 2 dias) que a limpeza ainda não apagou: recomeça do zero;
    -- - pendente vigente: reenvia só se o último e-mail saiu há mais de 15 minutos;
    -- - confirmada vigente: nada muda e nenhum e-mail sai.
    insert into public.lista_espera as e (email, aceite_versao, origem, confirmacao_enviada_em, apagar_em)
    values (lower(btrim(p_email)), p_versao, p_origem, now(), now() + interval '2 days')
    on conflict (email) do update set
      aceite_versao = excluded.aceite_versao,
      origem = excluded.origem,
      inscrito_em = case when e.apagar_em <= now() then now() else e.inscrito_em end,
      confirmado_em = null,
      avisado_em = null,
      confirmacao_enviada_em = now(),
      apagar_em = now() + interval '2 days'
    where e.apagar_em <= now()
       or (e.confirmado_em is null and (e.confirmacao_enviada_em is null or e.confirmacao_enviada_em <= now() - p_intervalo_reenvio))
    returning e.id into v_id;

    if v_id is null then
      return jsonb_build_object('resultado', 'nada');
    end if;

    -- Teto diário de e-mails de confirmação. Passou? Desfaz a gravação acima (bloco com exceção).
    if public.lista_espera_contar(public.lista_espera_chave_global('envio'), interval '1 day') > p_maximo_envios_dia then
      raise exception using errcode = 'P0001', message = 'lista_espera_limite_envio';
    end if;
  exception when raise_exception then
    if sqlerrm = 'lista_espera_limite_envio' then
      return jsonb_build_object('resultado', 'limite_envio');
    end if;
    raise;
  end;

  return jsonb_build_object('resultado', 'enviar', 'id', v_id);
end;
$$;

-- 3. Confirmação ---------------------------------------------------------------------------
-- O servidor só chama depois de conferir o token do link (HMAC do id + validade de 48 horas).
-- Devolve 'confirmada', 'ja_confirmada' ou 'nao_encontrada' (saiu da lista, venceu ou nunca existiu).
create or replace function public.lista_espera_confirmar(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.lista_espera
  set confirmado_em = now(), apagar_em = now() + interval '6 months'
  where id = p_id and confirmado_em is null and apagar_em > now();
  if found then
    return 'confirmada';
  end if;
  if exists (select 1 from public.lista_espera where id = p_id and confirmado_em is not null and apagar_em > now()) then
    return 'ja_confirmada';
  end if;
  return 'nao_encontrada';
end;
$$;

-- O e-mail de confirmação não saiu (Resend fora do ar ou recusou): libera um novo envio na hora,
-- em vez de a pessoa esperar 15 minutos. Só mexe em pendente.
create or replace function public.lista_espera_envio_falhou(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.lista_espera set confirmacao_enviada_em = null where id = p_id and confirmado_em is null;
$$;

-- 4. Aviso só para quem confirmou -----------------------------------------------------------
create or replace function public.lista_espera_para_aviso(p_agora timestamptz default now())
returns table (id uuid, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.email from public.lista_espera e
  where e.confirmado_em is not null and e.apagar_em > p_agora and e.avisado_em is null
  order by e.confirmado_em;
$$;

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
  where id = any (p_ids) and confirmado_em is not null and apagar_em > p_agora and avisado_em is null;
  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

-- 5. Permissões: só o servidor do site (service_role) ----------------------------------------
revoke all on function public.lista_espera_inscrever(text, text, text, text, integer, integer, integer, interval, interval) from public, anon, authenticated;
revoke all on function public.lista_espera_confirmar(uuid) from public, anon, authenticated;
revoke all on function public.lista_espera_envio_falhou(uuid) from public, anon, authenticated;
revoke all on function public.lista_espera_para_aviso(timestamptz) from public, anon, authenticated;
revoke all on function public.lista_espera_marcar_avisado(uuid[], timestamptz) from public, anon, authenticated;
grant execute on function public.lista_espera_inscrever(text, text, text, text, integer, integer, integer, interval, interval) to service_role;
grant execute on function public.lista_espera_confirmar(uuid) to service_role;
grant execute on function public.lista_espera_envio_falhou(uuid) to service_role;
grant execute on function public.lista_espera_para_aviso(timestamptz) to service_role;
grant execute on function public.lista_espera_marcar_avisado(uuid[], timestamptz) to service_role;

comment on table public.lista_espera is 'T49/T54: e-mails para o aviso único de abertura da assinatura. Consentimento confirmado por e-mail; pendente some em 2 dias; confirmada fica 6 meses; saída apaga na hora. Escrita só pelo servidor.';
comment on column public.lista_espera.confirmado_em is 'T54: quando a pessoa clicou no link do e-mail de confirmação. Nulo = pendente (não recebe aviso).';
comment on column public.lista_espera.confirmacao_enviada_em is 'T54: último e-mail de confirmação enviado (segura reenvios: no máximo 1 a cada 15 minutos).';
comment on function public.lista_espera_inscrever(text, text, text, text, integer, integer, integer, interval, interval) is 'T54: limites atômicos + inscrição pendente; diz se manda o e-mail de confirmação. Só service_role.';
comment on function public.lista_espera_confirmar(uuid) is 'T54: confirma a inscrição (token do link conferido pelo servidor). Só service_role.';
comment on function public.lista_espera_envio_falhou(uuid) is 'T54: e-mail de confirmação não saiu; libera reenvio. Só service_role.';
comment on function public.lista_espera_para_aviso(timestamptz) is 'T49/T54: inscrições elegíveis ao aviso (confirmadas, vigentes e não avisadas). Só service_role.';
comment on function public.lista_espera_marcar_avisado(uuid[], timestamptz) is 'T49/T54: marca o aviso único, só em inscrições confirmadas e vigentes. Só service_role.';
