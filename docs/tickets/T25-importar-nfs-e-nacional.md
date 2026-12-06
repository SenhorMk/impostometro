# T25 · Importar a NFS-e do padrão nacional (nota de serviço)

| Campo | Valor |
|---|---|
| Status | 🟡 Código no [PR #67](https://github.com/SenhorMk/impostometro/pull/67) (06/12/2026). Diário: [`../diario/2026-12-06-t25-nfse-nacional.md`](../diario/2026-12-06-t25-nfse-nacional.md) |
| Marco e prioridade | C · P1 (era P2: "o padrão varia por município"; desde 01/2026 o padrão nacional é obrigatório para todos os municípios e é o que o autônomo vai emitir em 2027) |
| Depende de | T16 (leitor de XML), T17 (cálculo do lote), T34 (preparo), T35 (classificações). Nada no banco, nenhuma variável nova |
| Responsável | Agente executor. Mateus revisa e aprova o PR |
| Pedido | Mateus, 06/12/2026, pelo coordenador: aceitar o XML da NFS-e do Emissor Nacional na importação |

Como prestador de serviço (autônomo ou empresa), quero enviar os XMLs das minhas NFS-e do Emissor Nacional e ver a CBS e o IBS de 2027 de cada nota, com a mesma transparência das notas de produto.

## Fontes

- Esquemas oficiais da NFS-e nacional, leiaute v1.01, pacote de 24/11/2026: `NFSe_v1.01.xsd`, `DPS_v1.01.xsd`, `tiposComplexos_v1.01.xsd`, `tiposSimples_v1.01.xsd`, `tiposEventos_v1.01.xsd` (cópia usada: repositório público `nfse-nacional/nfse-php`, pasta `references/schemas/20261124`; origem: gov.br/nfse, documentação técnica).
- NT SE/CGNFS-e nº 009, v1.02 (23/10/2026), item 2.13: fórmula de `NFSe/infNFSe/IBSCBS/valores/vBC` de 2027 a 2032 = `vServ − vDescIncond − (vCalcAjusteBCIBSCBS ou vCalcAjusteBCLocImoveis) − vISSQN + vAjusteBCIBSCBSComExt`. https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc/nt-009-se-cgnfse-v1-02.pdf
- NT SE/CGNFS-e nº 004 (grupo IBSCBS da DPS): https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc
- Calculadora oficial (porte em `site/src/motor/`): aceita `nbs` (9 dígitos) no lugar de `ncm`, recusa os dois juntos (`NcmNbsSimultaneas`) e confere o NBS contra o anexo da classificação (`REG-012 NbsNaoVinculada`). **O motor não foi alterado.**

## Mapeamento XML → site

| Campo do site | De onde vem (NFS-e nacional) | Observação |
|---|---|---|
| `modelo` | — | `"NFS-e"` |
| `chave` | `NFSe/infNFSe@Id` sem o prefixo `NFS` | 50 caracteres, padrão `[0-9]{6}[0-9A-Z]{14}[0-9]{30}`; repetidas saem pela chave (T34) |
| `numero` / `serie` | `infNFSe/nNFSe` / `""` | a Sefin não reaproveita número inutilizado: um buraco na sequência pode ser normal (aviso continua "pode faltar nota") |
| `data` | `infDPS/dCompet` (senão `dhEmi`) | **Suposição:** no serviço, o mês que vale é o da competência |
| `municipio` / `uf` | `infNFSe/IBSCBS/cLocalidadeIncid` → `infNFSe/cLocIncid` → `serv/locPrest/cLocPrestacao` | **Suposição:** enquanto a nota não traz o local do IBS/CBS, o local de incidência do ISS vale. Prestação no exterior sem município: recusada com motivo |
| `emitente` | `infDPS/prest/CNPJ` ou `CPF` | o prestador, mesmo quando quem emitiu foi o tomador ou o intermediário (aviso) |
| `autorizacao` | `infNFSe/cStat` | 100, 102, 103, 107 = gerada; outro código = pendência; cancelamento vem por evento |
| item único `numero` | — | `1` (a NFS-e tem um serviço só) |
| item `nbs` / `ncm` | `serv/cServ/cNBS` / `""` | sem `cNBS`: o item não vai para a calculadora e aparece "não calculado" com o motivo |
| item `descricao` | `infNFSe/xNBS` → `infNFSe/xTribNac` | **LGPD:** `xDescServ` (texto livre, costuma ter nome do cliente, contrato) é ignorado |
| item `baseCentavos` | `infNFSe/IBSCBS/valores/vBC` (origem "nota"); senão `vServ − vDescIncond − infNFSe/valores/vISSQN` (origem "estimada") | mesma regra da NT 009; com `vAjusteBC` na DPS, aviso de que a base estimada pode estar maior |
| item `cst` / `cClassTrib` | `infDPS/IBSCBS/valores/trib/CST` / `cClassTrib` | sem eles, a pessoa confirma a classificação por NBS (T35) |
| tomador (`toma`), intermediário, endereços | — | nunca lidos |

Eventos (arquivo separado): `evento/infEvento/pedRegEvento/infPedReg` ou `pedRegEvento/infPedReg` solto, com `chNFSe` e o grupo `eNNNNNN`. `e101101` (cancelamento) e `e105102` (cancelamento por substituição) tiram a nota da soma; os outros viram pendência, como na NF-e.

Avisos na nota: ambiente de testes (`tpAmb=2`, sem valor fiscal); emitida pelo tomador/intermediário; substitui outra NFS-e; prestador MEI/Simples (`regTrib/opSimpNac` 2 ou 3: no Simples a CBS/IBS de 2027 vai no DAS, o valor é o da regra geral); ajuste de base não descontado.

Recusas com motivo: XML de NFS-e municipal (ABRASF `CompNfse`/`ConsultarNfseResposta` e similares), NFS-e sem DPS, sem município brasileiro, sem data, valor com mais de 2 casas.

## Critérios de aceite

- [x] `lerNota` lê `<NFSe>` do padrão nacional (com ou sem o grupo IBSCBS) e devolve uma `NotaLida` com `modelo: "NFS-e"` e um item com `nbs`.
- [x] Nada do tomador nem a descrição livre do serviço entra na nota lida (teste confere nome, CPF e texto).
- [x] Base da nota quando existe; senão estimada pela regra oficial de 2027, marcada como "estimada" na tela, no PDF e na planilha.
- [x] Classificação: a da nota (`cClassTrib`) ou confirmada pela pessoa por NBS; as especiais oferecidas vêm da tabela oficial (`/api/codigos` já aceitava 9 dígitos). Memória por empresa aceita contexto de NBS.
- [x] Pedido à calculadora com `nbs` e sem `ncm` (o porte recusa os dois juntos); `validarLote` aceita NCM **ou** NBS e recusa os dois.
- [x] Cancelamento por evento de NFS-e tira a nota da soma (T34).
- [x] NF-e e NFS-e no mesmo lote, cada item com o seu código; telas, PDF, planilha e comparação mostram "NBS" ou "NCM/NBS".
- [x] Conferência com a calculadora oficial em Docker: os pedidos montados das NFS-e de exemplo (integral, saúde com redução de 60%, classificação não vinculada) deram resposta **idêntica** à do porte (6 de 6, comparação byte a byte como no `porte:comparar`).
- [x] Inventário LGPD (`privacidade.ts`), `docs/lgpd.md` e `VERSAO_TERMOS` (2026-12-06) atualizados.
- [x] Testes de unidade (12 em `nfe.test.ts`), lint, tipos e build; teste no navegador em 390 px e 1366 px.
- [ ] Prova com um XML real baixado do Emissor Nacional (Mateus ou um usuário da prévia).

## Fora do escopo (próximos)

- NFS-e municipal (ABRASF e outros padrões): cada prefeitura tem um layout; a partir de 2026 o nacional é o obrigatório.
- Serviço prestado no exterior (exportação, `comExt`) e ajustes de base (`vAjusteBC`, imóveis): avisados ou recusados, não calculados por regra própria.
- Simples Nacional/MEI: segue o T24.
- A frase "emitidas de … a …" do resumo do preparo usa a data de competência para a NFS-e (o cartão da nota já diz "competência").
