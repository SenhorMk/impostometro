-- T43: linha do tempo do histórico de cálculos.
-- 1) Guarda o período das vendas de cada cálculo (para separar por mês das vendas, não pelo dia do cálculo).
-- 2) Deixa a pessoa escrever uma anotação curta no próprio cálculo (ex.: "enviado ao contador em 05/02").
-- Nada de número novo: os valores continuam os que a calculadora deu na hora.
-- Pode rodar mais de uma vez sem estragar nada (if not exists / drop if exists).

alter table public.calculos
  add column if not exists periodo_inicio date,
  add column if not exists periodo_fim date,
  add column if not exists anotacao text;

alter table public.calculos drop constraint if exists calculos_periodo_ok;
alter table public.calculos add constraint calculos_periodo_ok
  check (periodo_inicio is null or periodo_fim is null or periodo_fim >= periodo_inicio);

alter table public.calculos drop constraint if exists calculos_anotacao_ok;
alter table public.calculos add constraint calculos_anotacao_ok
  check (anotacao is null or char_length(anotacao) between 1 and 500);

-- Preenche o período dos cálculos que já existem, lendo o resultado guardado.
update public.calculos
set periodo_inicio = (detalhe -> 'resultado' ->> 'dataFatoGerador')::date,
    periodo_fim    = (detalhe -> 'resultado' ->> 'dataFatoGerador')::date
where periodo_inicio is null
  and origem = 'manual'
  and detalhe -> 'resultado' ->> 'dataFatoGerador' ~ '^\d{4}-\d{2}-\d{2}$';

update public.calculos c
set periodo_inicio = p.inicio, periodo_fim = p.fim
from (
  select id, min((n ->> 'data')::date) as inicio, max((n ->> 'data')::date) as fim
  from public.calculos, jsonb_array_elements(detalhe -> 'lidas') as n
  where origem = 'xml'
    and periodo_inicio is null
    and jsonb_typeof(detalhe -> 'lidas') = 'array'
    and n ->> 'data' ~ '^\d{4}-\d{2}-\d{2}$'
  group by id
) p
where c.id = p.id;

-- A pessoa só pode ALTERAR a anotação (os números e as versões continuam imutáveis), e só nas próprias linhas.
grant update (anotacao) on public.calculos to authenticated;

drop policy if exists anotar_os_proprios_calculos on public.calculos;
create policy anotar_os_proprios_calculos on public.calculos
  for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

comment on column public.calculos.periodo_inicio is 'T43: data da primeira venda do cálculo (manual: a data simulada; XML: a primeira nota).';
comment on column public.calculos.periodo_fim is 'T43: data da última venda do cálculo.';
comment on column public.calculos.anotacao is 'T43: anotação livre da própria pessoa, até 500 caracteres. Pode conter dado pessoal se a pessoa escrever: entra no "baixar meus dados" e é apagada com a conta.';
