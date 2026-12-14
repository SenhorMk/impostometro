# 14/12/2026: T73, relatório de saúde do site e do banco e as melhorias que ele pediu

## Escopo

O Mateus pediu um relatório de saúde depois do post do LinkedIn (~250 mil visualizações) e, em seguida, que todas as melhorias encontradas fossem feitas, incluindo a proteção do banco. Relatório (só números somados, sem dado pessoal): https://claude.ai/artifact/2bWEvijdagmRUbWaCjh2wN

## O que o relatório mostrou (09 a 14/12/2026)

| Medida | Número | Fonte |
|---|---|---|
| Pessoas no pico (10/12) | 2.181 em um dia, até 215 por hora | Vercel Web Analytics |
| Visitas (7 dias) | 3.727 | `funil_diario` |
| Cálculos grátis (7 dias) | 2.245 (60% das visitas) | `funil_diario` |
| Contas novas (7 dias) | 2 | `funil_diario` |
| Visitas a `/importar` | 0 | Vercel Web Analytics |
| Buscas sem resultado | 986 (860 termos; 283 eram pedaços de outra palavra) | `buscas_sem_resultado` |
| Erros de servidor (7 dias) | 1 (REG-018, cidade do RJ com estado RR) | Vercel, erros de runtime |
| Banco | 12 MB; avisos só "atenção" e "informação" | Supabase, issues |

## Fontes e skills

- Dados: conectores Supabase (`get_issues`, `execute_sql` só com leituras e contagens, `query_logs`) e Vercel (Web Analytics, erros de runtime, deploys). Tempo de resposta e eventos personalizados não estão no plano Hobby (402).
- Busca e dicionário: códigos tirados de `codigos-oficiais.json` (tabelas da calculadora oficial 1.7.3), procurados com `buscarCodigos`.

## Implementação

Ver o ticket [`T73`](../tickets/T73-saude-conversao-busca-banco.md).

## Comandos e resultados

- `node /tmp/calc.ts` (as 58 atividades do dicionário pelo porte, `lib/motor.ts`): 58 calculadas, 0 falhas. O `testes-dourados/atividades.py` (calculadora oficial) roda na CI.
- `npm test`: 330 testes, 0 falhas (6 novos em `busca-tolerante.test.ts`; o teste do agente "pão de queijo" continua com `buscaAmpliada`).
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`: sem erro.
- `next start` local: `/api/calcular` com município 3304557 e UF RR → 400 "Essa cidade não é do estado escolhido"; `/api/funil` `visita` → 204, `assinatura` → 400; `/api/codigos?q=engenharia elétrica` → parecidos.
- Playwright (iPhone 13 e 1366 px): aviso de CNAE, parecidos, troca para RR leva à capital 1400100, bloco "E agora?" depois do resultado; sem erro de página. Prints em `/mnt/project-files/telas-site/t73/`.
- SQL testado no PGlite com tabelas mínimas, rodado 2 vezes: anon sem `execute` em `contar_evento`, `service_role` com; anon sem TRUNCATE em `chaves_api`; authenticated mantém SELECT; anon sem INSERT em `buscas_sem_resultado`; política removida; 2 índices criados.

## Limitações

- O SQL não foi aplicado em produção (o conector do Supabase não grava; o Mateus cola no SQL Editor depois do deploy).
- Speed Insights só mede depois de ligado no painel da Vercel.
- As 6 atividades novas usam `000001` (o código oficial não traz tratamento especial); falta revisão de contador.
- Proteção contra senhas vazadas é só do plano Pro do Supabase.
- Busca por CNAE: só o aviso; mapear CNAE para NCM/NBS precisa da tabela oficial do IBGE.

## PR

[PR #85](https://github.com/SenhorMk/impostometro/pull/85).
