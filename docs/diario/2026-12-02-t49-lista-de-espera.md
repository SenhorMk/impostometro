# 02/12/2026: lista de espera sem conta (T49)

Pedido do Mateus (sprint de SEO, UI/UX e conversão, item 1.1): trocar o "Quero ser avisado" que leva a `/entrar` por um cadastro de acesso antecipado sem conta. Ticket: [`../tickets/T49-lista-de-espera-sem-conta.md`](../tickets/T49-lista-de-espera-sem-conta.md). Guarda decidida pelo Mateus: 6 meses desde a inscrição.

## Escopo e fronteira

- Feito: SQL, rotas de inscrição e de saída, formulário reutilizável `ListaEspera`, página `/lista-espera/sair`, testes e documentação de dados.
- Fora (de propósito, como diz o ticket): ligar o formulário ao card de preço da página inicial é do **T51**; o evento agregado de adesão segue o contrato do **T53**; o envio do aviso é operação posterior do Mateus.
- Motor, alíquotas e atividades: não tocados.

## Implementação

- `supabase/migrations/20261202120000_lista_espera.sql`: tabelas `lista_espera` (e-mail único normalizado, versão do aceite, origem, `apagar_em` = inscrição + 6 meses) e `lista_espera_limite` (chave HMAC diária do IP, 1 dia); funções `lista_espera_inscrever` (limite atômico + inscrição única), `lista_espera_sair`, `lista_espera_limpar(p_agora)`; RLS sem policy, sem permissão para `anon`/`authenticated`, funções só para `service_role`; `pg_cron` diário às 04h20 UTC.
- `site/src/lib/lista-espera.ts`: validação, HMAC (limite e token de saída), Siteverify (sucesso + hostname em produção), `processarInscricao` e `processarSaida` com dependências injetadas.
- `site/src/app/api/lista-espera/route.ts` e `.../sair/route.ts`: 10 pedidos/min por instância + limite do banco; 503 quando falta `TURNSTILE_SECRET_KEY`, `LISTA_ESPERA_SEGREDO` ou o Supabase; nada de e-mail, token ou corpo em log; bloqueios no registro de atividades só com motivo e rota.
- `site/src/components/ListaEspera.tsx`: e-mail com rótulo, caixa de aceite não marcada com link para `/privacidade#lista-espera`, Turnstile carregado só quando a pessoa foca o formulário, erros no campo com foco, `role=alert`/`role=status`.
- `site/src/components/SairDaLista.tsx` + `site/src/app/lista-espera/sair/page.tsx`: confirmação explícita por botão (POST), página `noindex, nofollow` e `referrer: no-referrer`.
- LGPD: base legal "consentimento" e tratamento "Lista de espera" em `privacidade.ts`, direito de retirar o consentimento, âncora por tratamento na política, `docs/lgpd.md` (registro, direitos, retenção e seção nova), `VERSAO_TERMOS` 2026-12-04, `.env.example`.

## Comandos e resultados

- SQL num Postgres 16 local com os papéis `anon`/`authenticated`/`service_role` e um `cron` simulado: rodado **duas vezes** sem erro; 5 inscrições por chave e a 6ª = `limite`; outra chave passa; janela de 1 h vencida zera o limite; e-mail inválido ou origem desconhecida recusados e o limite **não** conta (transação desfeita); `anon` e `authenticated` recebem "permission denied" em tabelas e nas três funções; **20 chamadas simultâneas do mesmo e-mail = 1 `nova` e 19 `existente`, 1 linha**; limpeza com relógio controlado: 1 s antes da fronteira apaga 0, na fronteira apaga 1 inscrição e 1 chave, reexecução apaga 0; `lista_espera_sair` apaga uma vez e devolve `false` na segunda.
- `npm test`: 174 de 174 (11 novos em `lista-espera.test.ts`); `npm run lint`, `npx next typegen`, `npx tsc --noEmit` e `npm run build` sem erros.
- Ponta a ponta local (`next start` com o Siteverify e o PostgREST simulados, as RPCs indo para o Postgres local com o SQL real): e-mail novo e repetido = mesma resposta 200, gravado `teste@exemplo.com` (normalizado) com origem `planos`, versão `2026-12-02` e guarda de 182 dias; 6ª tentativa do mesmo IP = 429; CAPTCHA recusado = 400; aceite falso = 400; o log do servidor não tem e-mail nem token; o Siteverify recebe só `secret`, `response` e `remoteip`. Saída: abrir a página (GET) não apaga; POST com token = 200 e apaga; repetir = 404; token adulterado = 400.
- Navegador (Chromium, Turnstile simulado), 390 px e 1366 px, **só teclado**: Tab leva ao e-mail; e-mail incompleto + Enter mostra o erro e devolve o foco ao campo com `aria-invalid`; sem aceite, o foco vai para a caixa; Espaço marca, Enter envia, aparece a confirmação. Prints em `telas-site/t49/` (arquivos do projeto): `celular-1-vazio`, `celular-2-erro-email`, `celular-3-sucesso`, `computador-1..3`, `celular-4-sair`, `celular-5-sair-ok`. O formulário foi montado numa página de teste temporária (não versionada), porque a ligação na home é do T51.

## Limitações

- O container não alcança a Cloudflare nem o Supabase: Siteverify e banco foram simulados no teste ponta a ponta. A prova real (domínio do widget e gravação no Supabase) fica para depois do SQL e das variáveis na Vercel.
- Leitor de tela real (NVDA/VoiceOver) não foi usado; foram conferidos rótulos, `role=alert`/`role=status` e foco.
- Posse do e-mail não é comprovada (sem confirmação dupla). Documentado em `lgpd.md`; se o Mateus quiser, é um passo a mais.
- Contagem de adesão espera o contrato do T53.

## PR

Ver o PR deste branch (`claude/project-thread-om8roo`).
