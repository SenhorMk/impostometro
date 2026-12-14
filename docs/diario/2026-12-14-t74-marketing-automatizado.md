# 14/12/2026 · T74 marketing automatizado

**Escopo:** agenda de posts no repositório, aprovação por merge, publicação automática no LinkedIn e no Instagram pelas APIs oficiais, gerador de carrossel, primeira semana de conteúdo e roteiros. Ticket: [T74](../tickets/T74-marketing-automatizado.md).

**Fontes conferidas (14/12/2026):** documentação de publicação de conteúdo do Instagram (JPEG, carrossel até 10, mídia por URL pública, limite por 24 h), Instagram com login do Instagram (sem página do Facebook), Share on LinkedIn (`w_member_social`, self-serve, 150 chamadas/dia por membro), Documents API do LinkedIn (dono pessoa, PDF ≤ 100 MB), gerador de token e refresh tokens do LinkedIn (só parceiros MDP). Links no `marketing/README.md`.

**Conteúdo:** fatos tirados de `site/src/dados/conteudo.ts` (guia "Preciso de CNPJ em 2027?", revisado pelo Mateus no PR #63) e `site/src/dados/aliquotas.json` (Resolução do Senado nº 61/2026). Carrossel "7 coisas" reaproveitado de `/mnt/project-files/divulgacao/` (T72).

**Comandos e resultados:**
- `node marketing/ferramentas/verificar.mjs` → 6 publicações em 3 posts, "Tudo certo".
- `node marketing/ferramentas/carrossel.mjs marketing/agenda/<pasta>` → 5 e 6 slides, sem estouro; conferidos numa folha de contato.
- `SIMULAR=1 AGORA=2026-12-16T12:10-03:00` → escolhe o post de 16/12 nas duas redes; `AGORA=2026-12-25` → os três ficam de fora (atraso > 72 h); `AGORA=2026-12-15` → nada.

**Não testado:** chamadas reais às APIs (sem chaves no ambiente do agente). Primeiro teste: Actions → Marketing → Run workflow em modo simulação, depois de o Mateus cadastrar os segredos.

**PR:** [#86](https://github.com/SenhorMk/impostometro/pull/86)
