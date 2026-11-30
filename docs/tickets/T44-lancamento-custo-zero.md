# T44 · Lançar o MVP com custo zero

| Campo | Valor |
|---|---|
| Status | 🟡 Plano e código em PR; passos de painel com o Mateus |
| Marco | A (divulgar a calculadora grátis) |
| Prioridade | P0 gratuito |
| Pontos | 3 |
| Depende de | T39 (critérios), T22 (funil), T13 (login) |
| GitHub | PR deste ticket (ver diário) |

## História

Como dono do produto, sem verba nenhuma, quero colocar o site no ar hoje com a calculadora grátis e a lista de espera, medir de onde vêm as visitas e começar a divulgar com conteúdo orgânico, para só gastar quando entrar dinheiro.

## Critérios de aceite

- [x] Plano com ordem, responsável e como conferir cada passo ([`../lancamento-custo-zero.md`](../lancamento-custo-zero.md))
- [x] Só serviços grátis, com limites conferidos nas páginas oficiais e o ponto em que deixam de ser grátis
- [x] PRs abertos juntados sem conflito (lint, testes, tipos e build verdes)
- [x] Medição de visitas sem cookie, sem parâmetros do endereço, registrada na política (LGPD)
- [x] Verificação do Search Console e do Bing por variável, sem mexer no código depois
- [x] Plano de conteúdo da primeira semana, sem números inventados
- [ ] SQLs aplicados, merge feito e `/api/acesso` com `"vendeAssinatura": false` em produção (Mateus)
- [ ] Login por e-mail funcionando para quem não é da equipe (SMTP do Resend) (Mateus)
- [ ] Web Analytics ligado e primeira visita contada (Mateus)
- [ ] Search Console verificado e sitemap enviado (Mateus)
