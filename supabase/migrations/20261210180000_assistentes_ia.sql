-- T67 · Assistentes de IA conectados à conta (MCP com login, OAuth 2.1 do Supabase).
--
-- Quando a pessoa autoriza um assistente (Claude, ChatGPT...), o Supabase entrega a ele um
-- token da conta com um campo a mais: client_id (o assistente). As regras do banco (RLS)
-- continuam valendo para esse token, mas ele seria tão poderoso quanto a própria pessoa logada.
--
-- Este arquivo deixa o assistente SÓ LER o que o conector usa (empresas e histórico) e o
-- proíbe de mudar ou apagar qualquer coisa direto no banco:
--   1. e_assistente_de_ia(): o pedido veio com token de assistente (client_id preenchido)?
--   2. regras "restritivas" (valem por cima das que já existem):
--        - perfis: assistente não lê nem muda;
--        - empresas e calculos: assistente lê, mas não grava, não altera e não apaga;
--        - assinaturas, aceites_termos e registro_atividades: assistente não lê;
--   3. apagar_minha_conta() e aceitar_termos() recusam token de assistente
--      (apagar a conta e aceitar termos são decisões só da pessoa, no site);
--   4. (revisão de segurança 3, dez/2026) registrar_dados_baixados() recusa token de assistente
--      (não deixa um assistente criar registro falso de "baixou os dados" na LGPD) e
--      minha_conta_tem_senha() não responde ao assistente (não é da conta dele saber).
--
-- Guardar uma importação no histórico pelo assistente (ferramenta importar_xml com guardar)
-- passa pelo servidor do site, que confere a permissão da conta e grava com a chave secreta.
-- Sessão normal do site (sem client_id) não muda em nada.
-- Explicação completa: docs/api-e-mcp.md (seção "Conector com login") e docs/lgpd.md.

-- 1. Ajudante ------------------------------------------------------------------------------
create or replace function public.e_assistente_de_ia()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'client_id') is not null, false);
$$;

revoke all on function public.e_assistente_de_ia() from public, anon;
grant execute on function public.e_assistente_de_ia() to authenticated, service_role;

comment on function public.e_assistente_de_ia() is 'T67: true quando o pedido usa token de assistente de IA (OAuth, client_id). Usada nas regras restritivas.';

-- 2. Regras restritivas ----------------------------------------------------------------------
drop policy if exists assistente_nao_usa_perfil on public.perfis;
create policy assistente_nao_usa_perfil on public.perfis
  as restrictive for all to authenticated
  using (not public.e_assistente_de_ia())
  with check (not public.e_assistente_de_ia());

drop policy if exists assistente_nao_grava_empresa on public.empresas;
drop policy if exists assistente_nao_altera_empresa on public.empresas;
drop policy if exists assistente_nao_apaga_empresa on public.empresas;
create policy assistente_nao_grava_empresa on public.empresas
  as restrictive for insert to authenticated
  with check (not public.e_assistente_de_ia());
create policy assistente_nao_altera_empresa on public.empresas
  as restrictive for update to authenticated
  using (not public.e_assistente_de_ia())
  with check (not public.e_assistente_de_ia());
create policy assistente_nao_apaga_empresa on public.empresas
  as restrictive for delete to authenticated
  using (not public.e_assistente_de_ia());

drop policy if exists assistente_nao_grava_calculo on public.calculos;
drop policy if exists assistente_nao_altera_calculo on public.calculos;
drop policy if exists assistente_nao_apaga_calculo on public.calculos;
create policy assistente_nao_grava_calculo on public.calculos
  as restrictive for insert to authenticated
  with check (not public.e_assistente_de_ia());
create policy assistente_nao_altera_calculo on public.calculos
  as restrictive for update to authenticated
  using (not public.e_assistente_de_ia())
  with check (not public.e_assistente_de_ia());
create policy assistente_nao_apaga_calculo on public.calculos
  as restrictive for delete to authenticated
  using (not public.e_assistente_de_ia());

drop policy if exists assistente_nao_le_assinatura on public.assinaturas;
create policy assistente_nao_le_assinatura on public.assinaturas
  as restrictive for select to authenticated
  using (not public.e_assistente_de_ia());

drop policy if exists assistente_nao_le_aceites on public.aceites_termos;
create policy assistente_nao_le_aceites on public.aceites_termos
  as restrictive for select to authenticated
  using (not public.e_assistente_de_ia());

drop policy if exists assistente_nao_le_atividades on public.registro_atividades;
create policy assistente_nao_le_atividades on public.registro_atividades
  as restrictive for select to authenticated
  using (not public.e_assistente_de_ia());

-- 3. Funções que só a pessoa pode chamar -------------------------------------------------------
create or replace function public.aceitar_termos(versao text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sem login' using errcode = '42501';
  end if;
  if public.e_assistente_de_ia() then
    raise exception 'Assistente de IA não aceita termos pela pessoa.' using errcode = '42501';
  end if;
  if aceitar_termos.versao is null or char_length(aceitar_termos.versao) not between 1 and 20 then
    raise exception 'versão inválida' using errcode = '22023';
  end if;
  -- Clique repetido na mesma versão não cria linha nova.
  if exists (select 1 from public.perfis p where p.usuario_id = auth.uid() and p.termos_versao = aceitar_termos.versao) then
    return;
  end if;
  insert into public.perfis (usuario_id, termos_versao, termos_aceitos_em)
  values (auth.uid(), aceitar_termos.versao, now())
  on conflict (usuario_id) do update set termos_versao = excluded.termos_versao, termos_aceitos_em = excluded.termos_aceitos_em;
  insert into public.aceites_termos (usuario_id, versao) values (auth.uid(), aceitar_termos.versao);
end;
$$;

revoke all on function public.aceitar_termos(text) from public, anon;
grant execute on function public.aceitar_termos(text) to authenticated;

create or replace function public.apagar_minha_conta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sem login';
  end if;
  if public.e_assistente_de_ia() then
    raise exception 'Assistente de IA não pode apagar a conta. Isso só se faz no site.' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.assinaturas a
    where a.usuario_id = auth.uid()
      and a.asaas_assinatura_id is not null
      and (a.status <> 'cancelada' or a.link_pagamento is not null)
  ) then
    raise exception 'Cancele a assinatura antes de apagar a conta.' using errcode = 'P0001';
  end if;
  delete from auth.users where id = auth.uid();
  perform public.registrar_lgpd('conta_apagada');
end;
$$;

revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

comment on function public.apagar_minha_conta() is 'Apaga a própria conta (T13). Recusa se a assinatura do Asaas ainda estiver viva e recusa token de assistente de IA (T67).';
comment on function public.aceitar_termos(text) is 'Grava o aceite de uma versão dos termos/privacidade (perfil + histórico). Recusa token de assistente de IA (T67).';

-- 4. Revisão de segurança 3 (dez/2026): mais duas funções que só a pessoa chama ---------------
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
  if public.e_assistente_de_ia() then
    raise exception 'Assistente de IA não registra download de dados pela pessoa.' using errcode = '42501';
  end if;
  perform public.registrar_lgpd('dados_baixados');
  perform public.registrar_atividade(auth.uid(), 'dados_baixados');
end;
$$;

revoke all on function public.registrar_dados_baixados() from public, anon;
grant execute on function public.registrar_dados_baixados() to authenticated;

create or replace function public.minha_conta_tem_senha()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(u.encrypted_password, '') <> ''
  from auth.users as u
  where u.id = auth.uid()
    and not public.e_assistente_de_ia();
$$;

revoke all on function public.minha_conta_tem_senha() from public, anon;
grant execute on function public.minha_conta_tem_senha() to authenticated;
