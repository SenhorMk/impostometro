# 05/12/2026 · T54: confirmação por e-mail da lista de espera

## Escopo

Pedido do Mateus (05/12): guiar a ligação do Turnstile e da lista de espera e fazer a inscrição **precisar de confirmação por e-mail**, com um e-mail de confirmação bonito. Ticket: [`../tickets/T54-lista-de-espera-confirmacao-email.md`](../tickets/T54-lista-de-espera-confirmacao-email.md).

## Estado encontrado (conferido pelos conectores, só leitura)

- Supabase de produção: tabelas e funções do SQL 20261202120000 **já existem**; `lista_espera` com 0 linhas.
- Vercel (Production): `TURNSTILE_SITE_KEY` existe (widget do login). **Faltam** `TURNSTILE_SECRET_KEY` e `LISTA_ESPERA_SEGREDO`. Nenhum valor foi lido (sem `decrypt`).
- O formulário `ListaEspera` não aparecia em nenhuma página (a home é do T51): criada a página `/lista-espera`.

## Fontes

- Resend, enviar e-mail (API HTTP, `Idempotency-Key`): <https://resend.com/docs/api-reference/emails/send-email>
- Next.js 16 `after()`: `site/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/after.md`
- Padrões de e-mail compatível (tabelas, estilos inline, botão VML para Outlook, PNG porque o Gmail não mostra SVG): já registrados em `docs/marca.md` e `docs/login-email.md`.

## Implementação

Ver a seção "Implementação" do ticket e "Confirmação por e-mail (T54)" em `docs/lgpd.md`.

## Comandos e resultados

| O quê | Real ou simulado | Resultado |
|---|---|---|
| `npm test` (site) | real, sem rede | 189/189 passaram (inclui token de confirmação, fluxo com `after`, envio pelo Resend simulado, e-mail) |
| `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build` | real | sem erro; rotas `/lista-espera`, `/lista-espera/confirmar` e `/api/lista-espera/confirmar` no build |
| `supabase/testes/lista_espera_confirmacao_teste.sql` | **Postgres 16 local real**; papéis, *default privileges* e `pg_cron` do Supabase **simulados** | todos os cenários: migração 2x, linha antiga vira pendente, privilégios, pendente não elegível, reenvio 15 min, falha libera reenvio, confirmar/já confirmada/não encontrada, 6 meses, confirmada não recebe e-mail, pendente vencida não confirma e é limpa, confirmada vencida recomeça, saída, limite por chave, teto diário desfaz a gravação |
| `supabase/testes/lista_espera_teste.sql` (T49) | Postgres local | continua passando (só a migração do T49) |
| `lista_espera_confirmacao_concorrencia.sh` | Postgres local, 20 conexões | 1 `enviar`, 19 `nada`, 1 linha |
| Ponta a ponta (`next start`) | site compilado; **Siteverify, Resend e PostgREST simulados** por um preload de `fetch` não versionado; as RPCs rodam o **SQL real** no Postgres local | 1ª inscrição 200 e 1 e-mail ao Resend (remetente, destinatário e assunto certos); 2ª igual 200 sem e-mail; link do e-mail aberto no Chromium: 0 POST ao abrir, `#t=` some da barra; clique confirma (`confirmado_em` gravado, `apagar_em` +6 meses); 2º navegador: "já estava confirmado"; token falso e token com validade adulterada: 400; log do servidor sem e-mail nem token (0 ocorrências) |
| Prévia do e-mail | Chromium, 760 px e 390 px | `telas-site/t54/email-confirmacao-*.png` nos arquivos do projeto; página de confirmação em `telas-site/t54/pagina-*.png` |

## Limitações

- **Não testado** em Gmail, Outlook e Apple Mail reais (o container não manda e-mail). Fazer na prova de produção: um Gmail e um Outlook/Hotmail.
- O formulário com o Turnstile real não foi aberto no navegador (o container não alcança a Cloudflare). A mudança no formulário é de texto e da mensagem de sucesso.
- Leitor de tela real não usado; foco e `role="status"`/`alert` seguem o padrão do T49.

## Pendências (Mateus)

SQL 20261205120000 no SQL Editor; `TURNSTILE_SECRET_KEY`, `LISTA_ESPERA_SEGREDO`, `RESEND_API_KEY` na Vercel; merge; teste real. Lista em `PARA-FAZER-MATEUS.txt`.

PR: (link no PR do GitHub, branch `claude/project-thread-sjputg`)
