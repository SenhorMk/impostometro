# T14 · Concluir Asaas com pagamento acesso e cancelamento verificáveis

| Campo | Valor |
|---|---|
| Status | 🟡 Código pronto; falta o teste no sandbox do Asaas (Mateus) |
| Marco | B |
| Prioridade | P0 assinatura |
| Pontos | A estimar após revisar o código existente |
| Depende de | T13, T15, T37 |
| GitHub | https://github.com/SenhorMk/impostometro/issues/17 |

## História

Como usuário, quero pagar pelo plano anunciado, receber acesso e cancelar sem precisar de intervenção manual.

## Estado existente

Há rotas de assinatura/webhook, regras e testes simulados. Em 27/11/2026 a Vercel tem, em Production, `ASAAS_ENVIROMENT`, `ASAAS_API_KEY_SANDBOX`, `ASAAS_API_KEY`, `Token_Autenticacao_Sandbox`, `Token_Autenticacao` e `SUPABASE_SECRET_KEY`, e o código passou a usar esses nomes (`site/src/lib/asaas-config.ts`). Valores, webhook no painel do Asaas e o percurso de ponta a ponta ainda não foram validados. Não criar outra integração do zero.

### Teste no sandbox (01/12/2026)

O Mateus assinou com a conta de teste e pagou o boleto de R$ 29,00 no sandbox. O Asaas mostrou a cobrança paga, mas a assinatura ficou "pendente": o webhook chegou no endereço certo (`/api/asaas/webhook` no domínio de produção) e o site respondeu **401 "token inválido"** (registro de atividades: `webhook_sem_token_valido` às 19:31, 19:41 e 19:51, horário de Brasília). O Mateus gerou um token novo e o colocou no Asaas e na Vercel (redeploy às 19:38), mas as tentativas seguintes ainda vieram com 401. Ou seja, a recusa de token inválido foi comprovada em produção; a liberação pelo webhook ainda não.

Para o acesso não depender só do aviso, a página da assinatura passou a conferir as cobranças direto no Asaas (plano B, `conferirPagamentos` em `site/src/lib/assinatura.ts`, chamado por `GET /api/assinatura`): assinatura "pendente" ou "atrasada" com cobrança paga da assinatura atual vira "ativa", com a mesma regra do aviso de pagamento confirmado. A lista vem do Asaas com a chave do site, então não pode ser forjada. Cancelamento, estorno e suspensão continuam só pelo webhook.

## Escopo

- Conferir separação de sandbox e produção e os segredos somente nos destinos corretos.
- Validar o percurso completo de compra, atualização de assinatura e cancelamento.
- Manter cobrança indisponível na interface enquanto o ambiente publicado não estiver validado.

## Critérios de aceite

- [ ] Chave, ambiente, URL do webhook e token correspondem ao mesmo ambiente e ficam fora do Git e do navegador.
- [ ] No sandbox, criar assinatura e comprovar liberação após confirmação de pagamento, sem tratar clique no checkout como pagamento.
- [ ] Webhook autenticado recusa token inválido e eventos repetidos não duplicam efeitos. (Recusa de token inválido comprovada em produção em 01/12/2026; falta o aviso válido passar.)
- [ ] Exercitar pendência, atraso, cancelamento, estorno e falha de comunicação; o acesso segue regras documentadas.
- [ ] Usuário cancela e vê status e vigência coerentes; não há nova recorrência indevida após o cancelamento confirmado.
- [ ] Preço e periodicidade exibidos correspondem ao que o servidor envia ao gateway.
- [ ] Validação de produção é registrada; uma transação real exige autorização específica do dono e não é disparada por este ticket automaticamente.

## Verificação

Cenários no sandbox e reconciliação de estados no banco. Confirmar rotas, eventos e regras com documentação vigente durante a implementação.

## Fora do escopo

Cobrança real sem autorização, alteração de preço por suposição ou substituição do Asaas.

## Referências e implementação

Origem: [relatório e ajuste orgânico](../estrategia-assinatura.md). Ordem e critérios dos marcos: [plano de implementação](../plano-implementacao.md).

Relacionados: [T37](T37-acesso-gratis-previa-e-assinatura.md), [T39](T39-criterios-de-lancamento-gratuito-e-pago.md).

Arquivos ou destinos previstos: `site/src/lib/asaas.ts`, `site/src/lib/assinatura.ts`, `site/src/app/api/asaas/webhook/route.ts`, `site/src/app/api/assinatura/route.ts`.

Skills: `supabase:supabase`, `vercel:verification` e, para segredos, `vercel:env-vars`.

Os critérios desta revisão medem a entrega no ambiente indicado. Código em PR, teste simulado e configuração salva não significam validação em produção. Em tickets usados por dois marcos, registrar separadamente quais critérios de cada marco foram verificados.

Não contratar recursos pagos nem enviar mensagens a terceiros sem autorização. Não alterar o motor para atender a requisitos de interface ou relatório. Registrar evidências, limitações e próximo passo no diário.

---
[← Todos os tickets](README.md) · [Plano de implementação](../plano-implementacao.md)
