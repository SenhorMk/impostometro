# 10/12/2026: CBS de 10,4% (Senado) e calculadora oficial 1.7.3

## Por que

Um comentário no LinkedIn disse que a calculadora estava desatualizada e que os exemplos batiam com uma versão passada das publicações oficiais. Conferimos as duas coisas:

| O quê | No site (antes) | Mais recente oficial | Situação |
|---|---|---|---|
| Calculadora da Receita | 1.7.2 (tabelas V0073) | **1.7.3** de 26/11/2026 (tabelas V0074) | desatualizada, mas sem efeito em valores |
| CBS 2027 | 11,2% (TCU 11,3% − 0,1) | **10,5% de referência** aprovada pelo Senado em 09/12/2026 (PRS 76/2026) → **10,4%** cobrada em 2027 | desatualizada: o comentário tinha razão |
| IBS 2027 | 0,05% + 0,05% | 0,1% em teste (sem mudança) | atual |
| Tabela cClassTrib (reduções) | IT 2025.002 v1.71 | v1.71 | atual |
| Decreto 13.194/2026 e Resolução CGIBS 23/2026 (02/12/2026) | — | revisam os regulamentos; não mudam alíquotas nem as reduções que o site calcula | sem efeito no site |

## O que mudou

1. **Calculadora 1.7.3.** O CHANGELOG da Receita diz só: migração `V0074` muda vigências das tabelas `CLASSIF_NBS_INDOP_LC` e `INDICADOR_OPERACAO_IBS_CBS` (indicador de operação da NFS-e). O porte não usa essas tabelas, então não houve código a traduzir. Atualizamos `Dockerfile`, `docker-compose.yml`, CI, `versao.ts`, as tabelas exportadas (só a linha da versão do banco mudou) e a resposta oficial de exemplo (idêntica à da 1.7.2).
2. **Testes dourados:** os 30 valores bateram na 1.7.3 sem nenhuma diferença. Rodamos `--gerar` apenas para gravar `motor: 1.7.3` e `tabelas: V0074` nos arquivos (60 linhas, só versão).
3. **CBS 10,4%** em `site/src/dados/aliquotas.json` (`versaoTabela` 2026-12-10), com explicação, histórico (11,2% e 8,8%) e fontes do Senado. Continua `provisorio` até a resolução sair no Diário Oficial.
4. O aviso de "alíquota provisória" agora vem do campo `aviso` do JSON (`avisoProvisorio()` em `src/lib/aliquotas.ts`) e é usado no resultado, no resultado do lote e no relatório. Antes o texto "o Senado pode mudar até 15/12/2026" estava repetido em três arquivos.
5. Página inicial: pergunta frequente e calendário falam de 10,5%/10,4%. Os números de exemplo (setores, recibo, 52 páginas por atividade) são calculados pelo porte com a tabela, então mudaram sozinhos.

## Comandos e resultados

```
./scripts/validar-calculadora.sh        ✅ exemplo oficial bateu (1.7.3)
python3 testes-dourados/dourados.py     ✅ 30 de 30
python3 testes-dourados/atividades.py   ✅ 52 atividades
npm run porte:comparar                  ✅ 1519 de 1519 pedidos IDÊNTICOS à oficial 1.7.3
npm test                                ✅ 248 testes
npm run lint, next typegen, tsc         ✅
npm run build                           ✅
```

A imagem oficial foi montada nesta máquina com o `.jar` e o banco compilados a partir da tag `1.7.3` (o build do Docker esbarrou no proxy da nuvem); a CI repete o build normal do `Dockerfile`.

Telas: `telas-site/cbs-10-4/` (celular e computador, início e página de atividade).

## Pendências

- Quando a resolução do Senado for publicada no Diário Oficial: conferir o número e mudar `status` para `"oficial"`.
- Se uma lei fixar outra alíquota para 2027, trocar `cbs`.
- Redutor de compras governamentais (39,7% aprovado pelo Senado): o site não calcula compra governamental, e a tabela oficial da Receita ainda está com 0.
