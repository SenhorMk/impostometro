# T47 · Segunda revisão de segurança (depois do login com senha e da área da conta)

| Campo | Valor |
|---|---|
| Status | 🟡 Código em PR; SQL aplicado e Firewall ligado (01/12); 2FA, proteção da `main` e CAPTCHA com o Mateus |
| Marco | A |
| Prioridade | P0 (pedido do Mateus em 01/12/2026: "ter certeza que não tem vazamento de dados") |
| Pontos | 3 |
| Depende de | revisão de 27/11 (PR #28), T13, T41, T43, T45 |
| GitHub | PR deste ticket (ver diário) |

## História

Como dono do site, quero ter certeza de que nenhuma conta lê dados de outra, de que ninguém usa a parte paga de graça e de que os golpes clássicos não funcionam, antes de abrir a assinatura.

## Critérios de aceite

- [x] RLS e permissões de todas as tabelas e funções conferidas no banco de produção; tentativa real de leitura e gravação com a chave pública recusada.
- [x] Rotas `/api` conferidas (login, autorização, validação, limite de pedidos, tamanho do corpo), com testes contra a produção.
- [x] Webhook do Asaas: token, reenvio e aviso falso; todo aviso que muda a assinatura conferido no Asaas.
- [x] `MODO_ACESSO` e pagamento: sem caminho para importar além do limite da prévia ou sem assinatura.
- [x] XSS, injeção, XML (XXE, bombas), CSRF, open redirect do login, enumeração de e-mails.
- [x] Segredos no git (histórico todo) e no JavaScript do navegador; arquivos expostos.
- [x] Cabeçalhos de produção; `npm audit`; dados pessoais em logs.
- [x] Correções com testes; lint, testes, tipos e build.
- [x] Relatório em linguagem simples em `docs/seguranca.md`.
- [x] SQL `20261201200000_revisao_seguranca_2.sql` rodado no SQL Editor (Mateus, 01/12; gatilhos conferidos no banco).
- [x] Firewall da Vercel: regra `/api` publicada e conferida (01/12).
- [ ] 2FA, alertas do GitHub (Mateus disse que fez) e proteção da `main` (Mateus).
- [ ] CAPTCHA no login (depende da conta Cloudflare do Mateus).

## Notas

Relatório: [`seguranca.md`](../seguranca.md), seção "Revisão de 01/12/2026". Evidências: [diário](../diario/2026-12-01-t47-seguranca.md).
