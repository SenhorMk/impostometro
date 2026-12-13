# 13/12/2026: CBS de 2027 passa de "provisória" para oficial (Resolução do Senado nº 61/2026)

## Por que

Uma análise externa colada pelo Mateus apontou que o site ainda chamava a CBS de 2027 de "provisória" e dizia que o texto "ainda vai à promulgação". Antes de mudar, conferimos em fonte oficial.

## O que foi conferido

| Fonte | O que diz |
|---|---|
| [Tramitação do PRS 76/2026 no site do Senado](https://www25.senado.leg.br/web/atividade/materias/-/materia/176876) | "11/12/2026 - TRANSFORMADA EM NORMA JURÍDICA": Resolução do Senado Federal nº 61, de 2026, promulgada em 10/12/2026, publicada no DOU de 11/12/2026, Seção I, pág. 4 |
| Cópia do DOU nº 233, de 11/12/2026, Seção 1 (republicada por [reformatributaria.com](https://www.reformatributaria.com/wp-content/uploads/2026/12/resolucao-senado-61-2026-dou-aliquota-cbs.pdf)) | art. 1º: alíquota de referência da CBS de 10,5% para 2027; art. 2º: redutor de 39,7% nas compras da administração pública; art. 3º: vigência na publicação |

O site oficial do DOU (`in.gov.br`) e os dados abertos do Senado estão bloqueados no ambiente de nuvem do agente; a página de tramitação do Senado foi lida pela busca web. **Suposição:** o número da página do DOU é o que o Senado registra (pág. 4).

O número não mudou: 10,5% de referência, 10,4% cobrada em 2027 (redutor de 0,1 p.p.). Nenhum valor calculado muda.

## O que mudou

1. `site/src/dados/aliquotas.json`: `status` `"oficial"`, campo novo `norma` ("Resolução do Senado nº 61/2026"), explicação da CBS com as datas (aprovação, promulgação, DOU), fonte da tramitação do Senado no topo, fonte da CNN ("vai à promulgação") removida, `aviso` removido, pendência de conferir o DOU removida. `versaoTabela` 2026-12-10 → 2026-12-13 (cálculos guardados com a tabela anterior mostram o aviso de tabela diferente; os números são os mesmos).
2. `periodoAliquotas.norma` no resultado (`tipos.ts`, `motor.ts`). As telas mostram o nome da norma onde antes diziam "provisória":
   - recibo da página inicial: "Alíquota CBS (Resolução do Senado nº 61/2026)";
   - conversa de exemplo com a IA: "Alíquota da CBS conforme a Resolução do Senado nº 61/2026, calculadora 1.7.3";
   - conta aberta do resultado e páginas por atividade: "(Resolução do Senado nº 61/2026)" em vez de "(oficial)"/"(publicada)".
3. `descricaoAliquota()` em `src/lib/aliquotas.ts`: a frase abaixo da tabela de setores vem da tabela ("com a alíquota de 2027 fixada pela Resolução do Senado nº 61/2026").
4. Pergunta frequente e calendário da página inicial citam a resolução e o DOU de 11/12/2026, e dizem que uma lei ainda pode mudar o número (sem prometer que é definitivo).
5. Artigo "Quanto vou pagar…" e explicação da conciliação deixaram de falar em "hipótese provisória". API e MCP já liam `status` e `aviso` da tabela: agora respondem `status: "oficial"` e `aviso: null` sem mudança de código.
6. Docs: `manutencao.md`, `decisoes.md`, `backlog.md`, T03, `arquitetura.md`, `api-e-mcp.md`, `roteiro-video.md`.

Sem SQL, sem variável nova, sem mudança no porte (`src/motor/`) nem nos testes dourados.

## Comandos e resultados

```
npm test                                ✅ 324 testes
npm run lint, next typegen, tsc         ✅
npm run build                           ✅
navegador (celular e computador)        ✅ página inicial: 0 "provisória", 0 "promulgação", 4 menções à Resolução nº 61/2026
GET /api/v1/aliquotas?data=2027-03-01  ✅ status "oficial", aviso null
```

Não rodamos `porte:comparar` nem os dourados: nada no porte, na calculadora ou nas atividades mudou.

Telas: `telas-site/cbs-oficial/` (recibo, conversa com a IA e tabela de setores, celular e computador).

## Pendências

- Se uma lei federal fixar outra alíquota de CBS para 2027, atualizar `cbs`, `explicacao` e `norma` e os dois textos escritos da página inicial.
- Redutor de 39,7% para compras governamentais: o site não calcula compra governamental (sem mudança).
