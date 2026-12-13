# T03 · Tabela de alíquotas 2027 versionada, com fonte oficial

| Campo | Valor |
|---|---|
| Status | ✅ Feito (valor oficial desde 13/12/2026) |
| Épico | E0 Estudo e decisões |
| Sprint | S0 |
| Prioridade | P0 |
| Pontos | 2 |
| Depende de | nada |

## História

Como empresário, quero que cada resultado use alíquotas com fonte oficial, para confiar no número.

## Critérios de aceite

- [x] Arquivo versionado com CBS, IBS estadual e IBS municipal de 2027, início de vigência e link da fonte (`site/src/dados/aliquotas.json`).
- [x] Valores de partida pesquisados: CBS 11,2% provisória (TCU 11,3% − 0,1 p.p.), IBS 0,05% + 0,05%. (O backlog original dizia 8,8%.) **Atualizado em 10/12/2026:** CBS 10,4% (Senado fixou a referência em 10,5% em 09/12/2026, PRS 76/2026).
- [x] Confirmar a CBS na resolução do Senado (prazo 15/12/2026) e marcar como oficial. **Feito em 13/12/2026:** Resolução do Senado nº 61/2026, DOU de 11/12/2026, Seção 1, pág. 4 ([diário](../diario/2026-12-13-cbs-resolucao-senado-61.md)).
- [x] Painel de administração fica para depois (T29); mudar alíquota = editar o arquivo ([`manutencao.md`](../manutencao.md)).

---
[← Todos os tickets](README.md) · [Status geral](../backlog.md)
