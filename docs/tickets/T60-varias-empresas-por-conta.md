# T60 · Várias empresas na mesma conta, com troca rápida

| Campo | Valor |
|---|---|
| Status | 🟡 Código no [PR #66](https://github.com/SenhorMk/impostometro/pull/66). Falta: merge (o site novo funciona com o banco antigo) e **depois** o SQL `20261206150000_varias_empresas.sql` no SQL Editor; conferir em produção com duas contas de teste. Diário: [`../diario/2026-12-06-t60-varias-empresas.md`](../diario/2026-12-06-t60-varias-empresas.md) |
| Marco e prioridade | B · P0 para o público contador (direção de marketing de 06/12/2026: contadores são um dos dois públicos) |
| Depende de | T15 (empresa), T18/T43 (histórico), T48 (registro de atividades), T41 (baixar meus dados) |
| Relacionado | É a base do T32 ("painel do contador com várias empresas"); T59 (painel do mês) deve filtrar pela empresa em uso |
| Responsável | Agente de banco e conta. Mateus roda o SQL e decide o limite por plano |

Como contador, quero cadastrar as empresas dos meus clientes na mesma conta e trocar entre elas num clique, para que o histórico, as planilhas e os relatórios de cada cliente fiquem separados e eu nunca misture as notas de um com as de outro.

## Critérios de aceite

- [x] Uma conta tem de 0 a N empresas (`empresas.id` próprio; antes a chave era `usuario_id`). A empresa que já existia vira a primeira, com apelido = razão social ou "Minha empresa".
- [x] Cada empresa tem um **apelido** (1 a 60 caracteres) para a troca rápida; CNPJ e razão social seguem opcionais.
- [x] O mesmo CNPJ não entra duas vezes na mesma conta (índice único parcial); contas diferentes podem ter o mesmo CNPJ (dois contadores com o mesmo cliente).
- [x] **Troca rápida** no menu da conta (todas as seções) e "Usar esta" na lista; a escolha fica neste navegador e vale para a calculadora, a importação e o histórico.
- [x] Cálculo novo vai para a empresa em uso (`calculos.empresa_id`). A calculadora da página inicial diz "Guardado no histórico de X".
- [x] Importação de XML: escolhe sozinha a empresa cujo CNPJ é o do emitente das notas; senão a em uso; a pessoa pode trocar; aviso quando o CNPJ das notas não é o da empresa escolhida.
- [x] Histórico abre na empresa em uso, com filtro "Todas as empresas" e "Cálculos sem empresa"; cada cálculo pode mudar de empresa; a comparação T36 só oferece cálculos da mesma empresa.
- [x] Planilha do histórico por empresa (nome do arquivo com a empresa) e coluna "Empresa" (protegida contra fórmula).
- [x] Apagar uma empresa avisa quantos cálculos ela tem e apaga junto (`on delete cascade`); outras empresas e contas não são tocadas.
- [x] **Isolamento testado no banco** (`supabase/testes/varias_empresas_teste.sql`, Postgres 16): sem login não lê; uma conta não lê, altera, apaga nem aponta cálculo para empresa de outra (mesmo sabendo o id); id, dono e data de criação forjados são ignorados; números do cálculo imutáveis; teto; apagar conta. Teste de mutação: tirar a chave composta ou a troca do dono faz o teste falhar.
- [x] Teto técnico de 50 empresas por conta, com trava contra cadastros simultâneos (`varias_empresas_concorrencia.sh`: 20 simultâneos a 10 do teto → exatamente 10 entram).
- [x] Registro de atividades: `empresa_salva/alterada/apagada` levam o id da empresa; `calculo_movido` novo. Nada de CNPJ, nome ou valor (teste confere).
- [x] LGPD: inventário (`privacidade.ts`), `docs/lgpd.md`, "Baixar meus dados" com **todas** as empresas, chave nova do navegador listada e limpa ao apagar a conta, `VERSAO_TERMOS` = `2026-12-06`.
- [x] Funciona antes do SQL ("modo antigo": uma empresa, troca escondida) e depois.
- [ ] SQL aplicado em produção e conferido com duas contas de teste (Mateus).
- [ ] **Decisão do T60:** limite de empresas por plano (proposta abaixo).

## Implementação

- SQL `supabase/migrations/20261206150000_varias_empresas.sql` (pode rodar 2x):
  - `empresas`: colunas `id uuid` (PK nova), `apelido`, `criado_em`; `unique (id, usuario_id)`; índice único `(usuario_id, cnpj) where cnpj is not null`; `usuario_id default auth.uid()`; `update` só nas colunas de dados (`apelido, uf, municipio, regime, cnpj, razao_social, atualizado_em`).
  - Gatilho `empresas_valores_do_servidor` (before insert): `usuario_id := auth.uid()` quando há login, `id`, `criado_em` e `atualizado_em` do banco. Roda antes do teto (ordem alfabética), então o teto nunca conta a conta de outro.
  - `limite_empresas_por_conta()` (hoje 50) + gatilho `limitar_empresas_por_conta` com `pg_advisory_xact_lock` por conta.
  - `calculos.empresa_id` + FK **composta** `(empresa_id, usuario_id) → empresas (id, usuario_id) on delete cascade`: o banco recusa empresa de outra conta mesmo que o id vaze (a FK ignora RLS, mas exige o mesmo dono). Índice `(usuario_id, empresa_id, criado_em desc)`. Cálculos antigos vão para a única empresa da conta.
  - `calculos`: `update` só em `anotacao, empresa_id` (política de update do dono, do T43).
  - `auditar_tabelas()` recriada (mesma do T48) com o id da empresa e `calculo_movido`.
- Site:
  - `src/lib/empresas.ts` (puro, testado): apelido, rótulo, ordem, empresa ativa, empresa das notas pelo CNPJ, aviso de emitente diferente, filtro do histórico.
  - `src/lib/empresas-navegador.ts`: lista/cria/altera/apaga, contagem de cálculos, empresa ativa (`localStorage` `calcula-reforma:empresa-ativa`, só `{conta, id, apelido}`), loja compartilhada (`useEmpresas`) e "modo antigo" (detecta a falta da coluna, 42703/PGRST204).
  - `components/conta/EmpresaPagina.tsx` (lista + aviso de apagar), `EmpresaConta.tsx` (formulário de uma empresa), `TrocaEmpresa.tsx` (menu), `PainelConta.tsx`, `VisaoGeral.tsx`.
  - `historico-navegador.ts`: `salvarNoHistorico(calculo, empresaId?)` (sem `empresaId` usa a ativa; se a empresa sumiu ou o banco não tem a coluna, guarda sem empresa) e `moverNoHistorico`. `Historico.tsx`: filtro, mudar de empresa, planilha por empresa. `Importador.tsx`: "Guardar no histórico de". `Calculadora.tsx`: aviso de onde guardou.

## Proposta de limite por plano (Decisão do T60, do Mateus)

Nada disso está ligado no código: hoje vale só o teto técnico de 50.

| Plano | Empresas | Por quê |
|---|---|---|
| Grátis / prévia | 1 | quem testa é o dono da própria empresa |
| Assinatura (R$ 29/mês) | até 3 | dono com matriz e filiais, ou MEI que também tem outra empresa |
| Contador (sugestão: R$ 79 a R$ 99/mês) | até 30 | carteira pequena; acima disso, conversar |

Para ligar: mudar `limite_empresas_por_conta()` para ler o plano da conta (tabela `assinaturas`) e mostrar o limite na página Empresas. O histórico também tem teto **por conta** (2.000 cálculos e 100 MB, T18/segurança); para um contador com 30 clientes pode ser pouco: decidir junto.

## Fora do escopo (de propósito)

- Convidar outra pessoa para a mesma empresa (equipe do escritório): exige papéis e outra regra de RLS.
- Empresa em uso guardada no banco (vale por aparelho, no navegador): evita gravação a cada troca e não é dado novo.
- Preencher a cidade da calculadora grátis com a da empresa em uso.
- Relatório PDF com o apelido da empresa da conta: o relatório já mostra o CNPJ do emitente das notas; o apelido muda com o tempo e não vai para o resultado guardado.
