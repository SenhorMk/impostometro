# Entrega T62 · Várias empresas por conta (06/12/2026)

## Escopo

Pedido do Mateus (06/12): o contador precisa de várias empresas (clientes) na mesma conta, com troca rápida, e o histórico e os relatórios separados por empresa; testar o isolamento a fundo; LGPD e segurança; limite por plano é decisão dele. Ticket: [T62](../tickets/T62-varias-empresas-por-conta.md).

## O que mudou

- Banco: empresa com id próprio e apelido, teto de 50 por conta, CNPJ único por conta, histórico com `empresa_id` e chave estrangeira composta (nunca aponta para empresa de outra conta), apagar empresa apaga os cálculos dela, registro de atividades com o id da empresa.
- Site: página **Empresas** (lista, cadastrar, alterar, apagar com contagem), **troca rápida** no menu da conta, histórico por empresa (filtro, mudar cálculo de empresa, planilha da empresa), importação escolhe a empresa pelo CNPJ das notas e avisa quando não bate, calculadora diz em qual empresa guardou, visão geral mostra a empresa em uso.
- LGPD: inventário, "Baixar meus dados" com todas as empresas, chave nova do navegador, `VERSAO_TERMOS` 2026-12-06.

## Fontes e skills

- Documentação do PostgreSQL: chave estrangeira composta e `MATCH SIMPLE` (empresa nula não é conferida), ordem dos gatilhos `before` (alfabética), `pg_advisory_xact_lock`, privilégio por coluna.
- Supabase: RLS por `auth.uid()`; a FK é conferida sem RLS, por isso o dono entra na chave.
- Padrão do repositório para "SQL ainda não aplicado" (42703/PGRST204), igual ao T43.

## Comandos e resultados

- `psql -v ON_ERROR_STOP=1 -d empresas_teste -f supabase/testes/varias_empresas_teste.sql` (Postgres 16 local, migrações das contas + dados no formato antigo + T62 duas vezes): **tudo ok** (11 blocos: migração dos dados, privilégios, anon, id/dono/data forjados, A contra B sabendo os ids, mesmo CNPJ em contas diferentes, teto, apelido, apagar empresa, registro sem dado da empresa, apagar conta).
- Teste de mutação: trocando a FK composta por simples, o teste falha em "cálculo de A gravado na empresa de B"; tirando a troca do dono no gatilho, falha por RLS. As proteções são as que seguram.
- `supabase/testes/varias_empresas_concorrencia.sh`: teto 50, 20 cadastros simultâneos a 10 do teto → 50 empresas, 10 recusadas.
- `npm test`: 201 testes passando (novos: `empresas.test.ts`, planilha com coluna Empresa, inventário/exportação com várias empresas).
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`: sem erros.
- Navegador (Playwright, Chromium): build local com Supabase simulado (conta e empresas fictícias), 390 px e 1366 px: empresas, aviso de apagar, cadastrar, histórico de uma empresa e de todas, visão geral, importação com aviso de CNPJ diferente. Sem erro de página, sem rolagem lateral. Prints em `/mnt/project-files/telas-site/varias-empresas/`.

## Limitações

- Não testado no Supabase de produção: o SQL é rodado pelo Mateus depois do merge. Banco de produção conferido (só leitura) em 06/12: 1 empresa, 0 cálculos, esquema igual ao das migrações.
- Teste local em Postgres 16; produção é 17 (nada usado aqui muda entre as versões).
- Limite por plano não ligado (Decisão do T62).
- O painel do mês (T59, PR #64) ainda soma a conta inteira; depois dos dois merges, filtrar pela empresa em uso (combinado com a thread do T59).
- PR: [#66](https://github.com/SenhorMk/impostometro/pull/66).

## Revisão e integração (Codex)

Integrado com o painel T59: filtra pela empresa ativa antes de ler e somar detalhes e oculta o resultado antigo durante a troca. Corrigida a reexecução da migração: não reatribui cálculos movidos para sem empresa nem troca apelidos escolhidos. Migração agora é atômica. PostgreSQL 16 descartável: suíte de isolamento e nova regressão passaram; concorrência com 20 cadastros e 10 vagas resultou em 50 empresas e 10 recusas. Nenhum SQL executado na produção.

