# 06/12/2026 · T25: NFS-e do padrão nacional na importação

## Escopo

Pedido do Mateus (pelo coordenador): a importação, que lia só NF-e e NFC-e, passa a aceitar o XML da NFS-e do Emissor Nacional, a nota que o autônomo vai emitir em 2027. Ticket: [`../tickets/T25-importar-nfs-e-nacional.md`](../tickets/T25-importar-nfs-e-nacional.md).

## Fontes e skills

- Esquemas oficiais v1.01 (pacote de 24/11/2026) e NTs 004 e 009 da SE/CGNFS-e (links no ticket). A fórmula da base de 2027 veio da NT 009 v1.02, item 2.13.
- Porte da calculadora: só foi usado, não mudou. Nenhuma skill externa.

## Implementação

- `site/src/lib/nfe.ts`: `lerNfse` (nota), `lerEventoNfse` (cancelamento), `codigoDoItem` (NCM ou NBS para mostrar). `ItemNota.nbs` novo; `NotaLida.modelo` aceita `"NFS-e"`.
- `site/src/lib/premissas.ts`: `nbsValido`, `codigoValido`; o contexto de classificação usa o código (NBS no serviço).
- `site/src/lib/lote.ts` e `lote-pedidos.ts`: item com `nbs` vai para a calculadora sem `ncm`; validação aceita um ou outro.
- Telas (`Importador`, `ResultadoLote`, `RelatorioImpressao`), `relatorio.ts`, `planilha.ts`, `cenarios.ts`: mostram NBS; texto da base estimada do serviço.
- `/importar`: texto do que a importação cobre.
- LGPD: `privacidade.ts`, `docs/lgpd.md`, `VERSAO_TERMOS = 2026-12-06`.
- Exemplos fictícios: `exemplos-nfe/nfse-nacional.xml` (com IBSCBS), `nfse-nacional-simples.xml` (sem IBSCBS, Simples, ambiente de testes), `nfse-cancelamento.xml`; o antigo `nfse.xml` virou `nfse-abrasf.xml`.

## Comandos e resultados

- `npm test`: 200 de 200 passando (12 em `nfe.test.ts`, 8 novos de NFS-e).
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`: sem erro.
- `/api/calcular-lote` com `MODO_ACESSO=previa`: NBS 115021000 + 000001 → CBS R$ 109,76 sobre R$ 980,00; NBS 123019900 + 200028 → "NBS não vinculada" (não calculado, com o motivo); NCM e NBS juntos → 400 "informe NCM ou NBS, não os dois".
- Calculadora oficial v1.7.2 em Docker (imagem do `calculadora/Dockerfile`, certificados do proxy da nuvem em `calculadora/certs/`, não versionados) × porte, com os pedidos montados das NFS-e de exemplo pelo mesmo caminho do site: **6 de 6 idênticos** (inclui saúde 200029 com redução de 60%: CBS R$ 19,15 sobre R$ 427,50, e dois casos REG-012).
- Navegador (Playwright, 390 × 844 e 1366 × 900): leitura, cancelamento por evento, escolha 200029 na lista oficial do NBS, cálculo e detalhe do item. Capturas em `/mnt/project-files/telas-site/t25/` (pasta do projeto).

## Limitações

- Não testado com XML real do Emissor Nacional (só exemplos montados a partir dos esquemas e de notas públicas de exemplo).
- `porte:comparar` não precisou rodar: `src/motor/` não mudou.
- Ver "Fora do escopo" no ticket.

## PR

[PR #67](https://github.com/SenhorMk/impostometro/pull/67)

## Revisão e integração (Codex)

Integrado com T59, T60 e T62 preservando os tratamentos LGPD e a leitura por foto. O painel mensal passa a preservar o NBS do serviço e exportar a coluna NCM/NBS; teste de regressão confere código, competência e soma em centavos. Conjunto integrado: 230 testes, lint e tipos passaram. Auditoria npm das dependências de produção: zero avisos conhecidos. Nenhuma alteração no motor. XML real do Emissor Nacional continua pendente.

