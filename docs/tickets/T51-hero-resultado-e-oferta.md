# T51 · Levar da primeira simulação à experiência mensal disponível

| Campo | Valor |
|---|---|
| Status | 🟡 Parte feita em 06/12/2026 (links e aviso de escopo); falta a oferta derivada de `/api/acesso` e o H1 |
| Marco e prioridade | A · P0 |
| Depende de | T33, T37, T38; T49 e T50 para os destinos |
| Origem | Planejador (02/12/2026), cópia no Google Drive do Mateus; texto completo lá. Aqui só o que já foi entregue e o que falta |

Como visitante, quero entender se a ferramenta atende minha empresa, calcular uma venda e só então conhecer o uso mensal.

## Feito nesta entrega

- [x] "Quero ser avisado" (card de preço da home) vai para `/lista-espera` (T49/T54, sem login), não mais para `/entrar`.
- [x] Botão "Ver um mês de exemplo" (card de preço) e link "Ver um mês de exemplo calculado" no convite do resultado, os dois para `/demonstracao` (T50).
- [x] Resultado diz para quem é a conta: regime regular (lucro presumido ou real); Simples Nacional e MEI ainda não.

## Falta

- [ ] Uma única decisão de oferta, vinda de `/api/acesso`, para home, resultado, FAQ e JSON-LD (hoje o card de preço é texto fixo).
- [ ] H1 e textos perto do formulário; capturas antes/depois, contraste AA e desempenho.
- [ ] Conferir visitante, conta grátis, assinante e cancelado quando a assinatura abrir.
