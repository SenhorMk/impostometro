# T64 · Fase de testes: quem entra na conta usa tudo grátis (assinatura em pausa)

| Campo | Valor |
|---|---|
| Status | 🟡 Código em PR. Sem SQL e **sem mudar variável**: a produção já está com `MODO_ACESSO=previa`, então vale no deploy do merge. Diário: [`../diario/2026-12-09-t64-fase-de-testes.md`](../diario/2026-12-09-t64-fase-de-testes.md) |
| Marco e prioridade | A · P0 (mais pessoas testando: contadores prospectados por e-mail e posts em comunidades) |
| Depende de | T37 (matriz de acesso), T14 (assinatura Asaas, que fica intacta) |
| Responsável | Agente de acesso e conta. Mateus aprova no PR |

Como contador ou empresário convidado para testar, quero criar a conta e já usar todas as funções (importar o mês inteiro, histórico, painel, relatório, várias empresas), sem cartão e sem esbarrar em "é para assinantes", para conseguir testar de verdade e dar retorno.

## O que mudou (técnico)

- `acesso-regras.ts`: no modo `previa`, conta logada (login conferido no servidor e assinatura lida sem erro) recebe a situação nova **`teste`**: `status 200`, limite `LIMITE_NOTAS_ASSINANTE` (500). Visitante sem conta segue em `previa` (20 notas, 6 lotes/10 min por IP) com convite "Criar conta grátis". Falha ao conferir o login ou a assinatura **não** libera: cai para visitante.
- `faseDeTestes(modo)` = `modo === "previa"`. `/api/acesso` devolve `faseDeTestes`; páginas do servidor (início, `/importar`, `/demonstracao`, `/lista-espera`) leem `modoDeAcesso()` no build.
- Preço e checkout escondidos na fase de testes: seção de planos da página inicial (R$ 0, "Criar conta grátis"), oferta paga fora dos dados estruturados do Google, demonstração, conta (Plano e cobranças, Visão geral), aviso na lista de espera. O formulário de assinar já não aparecia fora do modo `assinatura` (T37).
- Código da assinatura (Asaas, webhook, cancelamento, cobranças) **intacto**. Quem já assinou continua vendo e cancelando a assinatura.
- Anti-abuso igual: 60 pedidos/min por IP e 30/min por conta em `/api/calcular-lote`, 50 notas por pedido, teto de 50 empresas por conta no banco, CAPTCHA no cadastro.

## Critérios de aceite

- [x] Conta logada no modo `previa` importa até 500 notas por lote (teste de regra e teste com Supabase simulado).
- [x] Visitante continua com 20 notas e vê o convite para criar conta.
- [x] Token inventado ou falha ao ler o banco não liberam (testes).
- [x] Modos `assinatura` e `fechado` iguais a antes (matriz inteira nos testes); `faseDeTestes` é falso fora de `previa`.
- [x] Nenhuma tela promete cobrança na fase de testes; o texto diz que nada é cobrado sem a pessoa escolher assinar.
- [x] LGPD: nenhum dado novo coletado, nenhum fluxo novo; `privacidade.ts` e `VERSAO_TERMOS` não mudam.
- [x] Lint, testes, tipos e build; prints no celular e no computador.
- [ ] Conferir em produção com uma conta de teste depois do merge (agente ou Mateus).

## Como religar a cobrança depois

1. Vercel > projeto impostometro > Settings > Environment Variables > `MODO_ACESSO` > Edit > valor `assinatura` > Save.
2. Deployments > o mais recente > ⋯ > Redeploy.

Os textos de preço voltam sozinhos (dependem só de `MODO_ACESSO`). **Decisão do T64:** avisar os testadores por e-mail antes de cobrar e definir o que acontece com quem recebeu a oferta de 1 ano grátis (sugestão: cupom ou assinatura com valor zero por 12 meses, a decidir no T04).
