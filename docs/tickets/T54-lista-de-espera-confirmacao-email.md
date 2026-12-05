# T54 · Confirmar o e-mail da lista de espera (confirmação dupla)

| Campo | Valor |
|---|---|
| Status | 🟡 Código no [PR #60](https://github.com/SenhorMk/impostometro/pull/60). Falta: SQL 20261205120000 no SQL Editor, `TURNSTILE_SECRET_KEY`, `LISTA_ESPERA_SEGREDO` e `RESEND_API_KEY` na Vercel e a prova em produção. Diário: [`../diario/2026-12-05-t54-confirmacao-lista-espera.md`](../diario/2026-12-05-t54-confirmacao-lista-espera.md) |
| Marco e prioridade | A · P0 para captação |
| Depende de | T49 (lista de espera, na main), SMTP/domínio do Resend (T44, feito) |
| Responsável | Agente de integração e privacidade. Mateus cria as variáveis e roda o SQL |
| Decisão | Mateus, 05/12/2026: "a inscrição vai precisar confirmar o email sim" + e-mail de confirmação bonito |

Como visitante, quero confirmar meu e-mail com um clique para entrar na lista; como dono, quero que só endereços confirmados recebam o aviso (prova de posse e consentimento real).

## Critérios de aceite

- [x] Inscrição nasce **pendente** (`confirmado_em` nulo) e só entra em `lista_espera_para_aviso()`/`lista_espera_marcar_avisado()` depois de confirmada.
- [x] Token de confirmação opaco, assinado (HMAC-SHA256 com `LISTA_ESPERA_SEGREDO`), **com validade de 48 horas dentro da assinatura**, de propósito separado do token de saída; conferência em tempo constante; aceita o segredo anterior durante rotação.
- [x] Token no fragmento `#t=`; a página tira da barra e só confirma no clique (antivírus/pré-visualização não confirmam).
- [x] Resposta igual e no mesmo tempo para e-mail novo, pendente e já confirmado (envio depois da resposta com `after()`); confirmada não recebe e-mail novo.
- [x] Reenvio limitado (1 a cada 15 min por endereço) e teto global de 60 e-mails de confirmação por dia (folga para o login nos 100/dia do Resend grátis). Falha do Resend libera reenvio.
- [x] Pendente não confirmada é apagada em 2 dias; confirmada fica 6 meses contados da confirmação (**Suposição:** contar da confirmação; a decisão de 02/12 dizia "desde a inscrição", diferença máxima de 2 dias).
- [x] E-mail com a marca, responsivo, compatível com Gmail (PNG, estilos inline) e Outlook (tabelas, botão VML), versão em texto puro, link de saída, "não foi você?" e aviso de site independente.
- [x] Página própria `/lista-espera` com o formulário (endereço fixo para testar e para quem precisa de um link novo). O card da home continua no T51.
- [x] Inventário LGPD (`privacidade.ts`), `docs/lgpd.md`, `VERSAO_TERMOS` e `VERSAO_ACEITE_LISTA` atualizados; Resend entra como operador.
- [x] Testes: unidade (token, fluxo, envio, e-mail), SQL em Postgres 16 local (migração 2x, privilégios, pendente/confirmada, reenvio, teto, vencidas, saída) e concorrência (20 simultâneas = 1 linha e 1 e-mail).
- [ ] Prova em produção: inscrição real, e-mail chega no Gmail e no Outlook, confirmação grava `confirmado_em`.

## Implementação

- SQL `supabase/migrations/20261205120000_lista_espera_confirmacao.sql`: colunas `confirmado_em`, `confirmacao_enviada_em`; `apagar_em` padrão 2 dias; `lista_espera_inscrever` devolve `jsonb {resultado: enviar|nada|limite|limite_envio, id?}` (teto de envio desfeito por exceção dentro de bloco); novas `lista_espera_confirmar(uuid)` → `confirmada|ja_confirmada|nao_encontrada` e `lista_espera_envio_falhou(uuid)`; aviso só para confirmadas. Tudo só `service_role`.
- `site/src/lib/lista-espera.ts`: `tokenConfirmacao`, `conferirTokenConfirmacao`, `linkConfirmacao`, `VALIDADE_CONFIRMACAO_HORAS`, `processarInscricao` (devolve `depois` para o `after()`), `processarConfirmacao`.
- `site/src/lib/email-lista-espera.ts`: `montarEmailConfirmacao` (HTML + texto) e `enviarPeloResend` (API HTTP, `Idempotency-Key`, sem biblioteca nova). Prévia: `node scripts/email/previa-confirmacao.ts`.
- Rotas: `POST /api/lista-espera` (agora manda o e-mail), `POST /api/lista-espera/confirmar`. Páginas: `/lista-espera`, `/lista-espera/confirmar` (componente `ConfirmarLista`).
- Variáveis: `RESEND_API_KEY` (nova, obrigatória para a lista), `EMAIL_REMETENTE` (opcional).

## Ordem para ligar (Mateus)

1. Criar `TURNSTILE_SECRET_KEY`, `LISTA_ESPERA_SEGREDO` e `RESEND_API_KEY` na Vercel (Production, Sensitive).
2. Rodar o SQL 20261205120000 no SQL Editor (pode rodar 2x). Qualquer ordem entre 1, 2 e o merge é segura: sem o SQL novo, a rota responde 503 (indisponível); sem as variáveis, também.
3. Merge do PR (publica o site). Testar em `/lista-espera` com um Gmail e um Outlook/Hotmail.
