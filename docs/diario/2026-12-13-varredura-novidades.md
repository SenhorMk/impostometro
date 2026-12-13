# 13/12/2026: varredura de novidades oficiais

Pedido do Mateus: "o site tem que estar 100% atualizado". Depois do merge do PR #82 (CBS oficial pela Resolução do Senado nº 61/2026), conferimos o que mais mudou.

## O que foi conferido

| Item | Situação em 13/12/2026 | Efeito no site |
|---|---|---|
| Calculadora da Receita | tag mais nova continua **1.7.3**; o `HEAD` do repositório é só o merge da 1.7.3, sem diferença de arquivos (`git ls-remote` e `git diff 1.7.3 HEAD`) | nenhum |
| CBS 2027 | Resolução do Senado nº 61/2026 (PR #82) | já feito |
| IBS 2027 | 0,05% + 0,05% em teste (LC 214/2025); o CGIBS usa 18,7% só como referência de projeção, não para 2027 | nenhum |
| Regulamentos da CBS e do IBS | Decreto 13.194/2026 e Resolução CGIBS 23/2026 (02/12/2026), já vistos no diário de 10/12: não mudam alíquotas nem as reduções calculadas | nenhum |
| Tabela cClassTrib | continua na v1.71 (Portal NF-e e buscadores) | nenhum |
| **Emenda Constitucional 143/2026** (PEC 26/2026) | promulgada em 11/12/2026 ([Agência Senado](https://www12.senado.leg.br/noticias/materias/2026/12/11/congresso-promulga-emenda-do-ajuste-que-pode-poupar-r-1-trilhao-em-10-anos)); mantém o IPI até o Imposto Seletivo entrar em vigor | texto da página `/imposto-seletivo`, ajuda e artigo |
| **PL 6.155/2026** (Cide-Digital, CSLL, alíquotas do Imposto Seletivo da MP 1.399) | Senado aprovou em 10/12, Câmara votou as emendas em 11/12, **remetido à sanção** em 11/12; prazo de sanção/veto até 04/01/2027 ([tramitação no Senado](https://www25.senado.leg.br/web/atividade/materias/-/materia/176914)) | o site dizia "enviado ao Senado": corrigido |
| Início do Imposto Seletivo | **02/02/2027** pela MP 1.399/2026 ([Fenacon](https://fenacon.org.br/reforma-tributaria/medida-provisoria-regulamenta-o-imposto-seletivo-para-2027/)) | o site dizia só "começa em 2027": corrigido |

O site oficial do DOU (`in.gov.br`) e os dados abertos do Senado ficam bloqueados no ambiente de nuvem do agente; usamos as páginas de tramitação e a Agência Senado.

## O que mudou

1. `/imposto-seletivo`: começa em 02/02/2027 (MP 1.399), IPI mantido até lá (EC 143/2026), PL 6.155 enviado à sanção com prazo até 04/01/2027; duas fontes novas (tramitação do PL no Senado e notícia da EC 143).
2. Central de ajuda, pergunta do Imposto Seletivo: "a partir de 2 de fevereiro de 2027 (até lá continua o IPI)".
3. Artigo "Ajuste fiscal avança…": seção nova "Atualização de 13/12/2026" no topo, com a EC 143 e o envio do PL à sanção; o texto de 10/12 fica como registro e o artigo diz isso. `atualizadoEm` 2026-12-13.

Sem mudança no porte, na calculadora, nas alíquotas, nos dourados, sem SQL e sem variável.

## Limitação conhecida (sem mudança)

A tabela oficial da calculadora 1.7.3 dá ao Imposto Seletivo vigência a partir de **01/01/2027** e exige o grupo do IS para esses NCM desde essa data. O site segue a calculadora oficial (regra 2 do AGENTS.md): uma revenda simulada em janeiro de 2027 usa a classificação 200007, que de qualquer forma não cobra IS na revenda. Se a Receita mudar a vigência para 02/02/2027, a checagem semanal da calculadora traz a mudança.

## Comandos e resultados

```
npm test                         ✅
npm run lint, next typegen, tsc  ✅
npm run build                    ✅
```

## Pendências

- Quando o PL 6.155 for sancionado (até 04/01/2027): trocar "enviado à sanção" pelo número da lei e conferir vetos no Imposto Seletivo.
- Quando a Receita publicar as alíquotas do IS na calculadora: o teste-sentinela do T70 avisa (manutencao.md 4b).
