# 02/12/2026: lista de espera sem conta (T49)

Pedido do Mateus (sprint de SEO, UI/UX e conversão, item 1.1): trocar o "Quero ser avisado", que hoje leva a `/entrar`, por um cadastro de acesso antecipado sem conta. Ticket: [`../tickets/T49-lista-de-espera-sem-conta.md`](../tickets/T49-lista-de-espera-sem-conta.md) (PR #57). Implementação: PR #58. Guarda decidida pelo Mateus: 6 meses desde a inscrição.

Este diário tem duas partes: a entrega inicial (commit `4830fd2`) e a revisão de executor pedida pelo Mateus no mesmo dia, com os 10 pontos obrigatórios.

## Escopo e fronteira

- Feito: SQL, rotas de inscrição e de saída, formulário reutilizável `ListaEspera`, página `/lista-espera/sair`, testes e documentação de dados.
- Fora, de propósito, como diz o ticket: ligar o formulário ao card de preço da página inicial é do **T51**. O evento agregado de adesão segue o contrato do **T53**, que ainda não existe. O envio do aviso é operação posterior do Mateus. A página inicial não muda neste PR.
- Motor, alíquotas, atividades e cobrança: não foram tocados.

## Revisão de executor: diagnóstico dos 10 pontos

| # | Ponto | Como estava em `4830fd2` | Situação depois da revisão |
|---|---|---|---|
| 1 | Retirar o consentimento antes do aviso, sem conta | Só pelo contato (manual) ou pelo link do próprio aviso, que é o primeiro e-mail | **Corrigido.** `/lista-espera/sair` sem token mostra um formulário com e-mail + CAPTCHA. Apaga na hora e dá a mesma resposta esteja o e-mail na lista ou não. A confirmação da inscrição mostra "Mudou de ideia? Sair da lista" |
| 2 | Posse do endereço e inscrição por terceiros | Não comprovada, risco pouco descrito | **Documentado** em `lgpd.md`: inscrição e saída por terceiros, enumeração bloqueada, mitigação (CAPTCHA, limites, aviso único com saída). Confirmação dupla fica como **Decisão do T49**, porque exige o site enviar e-mail |
| 3 | Limite distribuído, concorrência e origem do IP | Limite atômico no banco ok. IP lido de `x-real-ip` em qualquer ambiente; IPv6 contado endereço a endereço; sem teto global | **Corrigido.** Os cabeçalhos só valem com `VERCEL` definido; fora dela tudo conta como `local`. A Vercel sobrescreve `x-forwarded-for`/`x-real-ip`, conforme a documentação. IPv6 é reduzido ao /64. Teto global por hora: 300 inscrições e 100 saídas |
| 4 | Rotação do segredo HMAC | Trocar `LISTA_ESPERA_SEGREDO` invalidava todos os links de saída já enviados | **Corrigido.** `LISTA_ESPERA_SEGREDO_ANTERIOR` confere links antigos durante 6 meses. Procedimento em `lgpd.md`, inclusive para segredo vazado |
| 5 | RLS, grants, SECURITY DEFINER | Ok, mas o teste não simulava os *default privileges* do Supabase | **Conferido e testado** com os *default privileges* do Supabase simulados. Todas as funções `security definer` têm `search_path` vazio. Os contadores internos não são `definer` e não dão permissão a ninguém, nem ao `service_role`. A assinatura antiga da função é removida |
| 6 | Vencida não elegível antes da limpeza | Não havia função de elegíveis. Inscrever de novo um e-mail vencido devolvia "existente", e a limpeza apagava a pessoa no dia seguinte | **Corrigido.** `lista_espera_para_aviso()` só devolve vigentes não avisadas. `lista_espera_marcar_avisado()` ignora vencidas e já avisadas. Vencida é renovada como nova |
| 7 | Nada pessoal em logs, analytics ou auditoria | `console.warn` sem dado pessoal, mas o token ia na query string (`?t=`), que aparece nos logs de acesso da Vercel | **Corrigido.** O token vai no fragmento `#t=`, que não chega ao servidor, aos logs, ao Analytics nem ao Referer, e a página o apaga da barra. Um teste confere que `console.*` não registra e-mail, token ou corpo |
| 8 | Acessibilidade e erros | Link dentro do `<label>`; foco perdido depois do sucesso; campo do erro deduzido do texto; `aria-describedby` no `<form>` | **Corrigido.** O link saiu do rótulo. O foco vai para a confirmação. O servidor devolve `campo` (`email`/`aceite`). O `aria-describedby` do `<form>` foi removido |
| 9 | Fronteira com T51 e T53 | Respeitada | **Mantida.** Nenhuma mudança na home e nenhum evento de funil |
| 10 | Simulado × real | Misturado no texto | **Separado** na tabela abaixo |

## Implementação (estado final)

- `supabase/migrations/20261202120000_lista_espera.sql`. Tabelas `lista_espera` e `lista_espera_limite`. Funções de uso, só para `service_role`: `lista_espera_inscrever` (limite por chave + teto global + inscrição única + renovação de vencida), `lista_espera_sair`, `lista_espera_sair_email`, `lista_espera_para_aviso`, `lista_espera_marcar_avisado` e `lista_espera_limpar(p_agora)`. Funções internas: `lista_espera_contar` e `lista_espera_chave_global`. Cron diário às 04h20 UTC.
- `supabase/testes/lista_espera_teste.sql` e `lista_espera_concorrencia.sh`: teste local reproduzível, com asserções que param o script ao falhar.
- `site/src/lib/lista-espera.ts`: validação, `ipDoVisitante`, `ipParaLimite`, HMAC (limite, token, rotação), Siteverify, `processarInscricao`, `processarSaida` e `processarSaidaPorEmail`, com dependências injetadas.
- Rotas: `site/src/app/api/lista-espera/route.ts` e `.../sair/route.ts`.
- Telas: `site/src/components/ListaEspera.tsx`, `site/src/components/SairDaLista.tsx` e `site/src/app/lista-espera/sair/page.tsx` (`noindex, nofollow`, `no-referrer`).
- LGPD e configuração: `privacidade.ts` (base "consentimento", tratamento, direito), âncora por tratamento na política, `docs/lgpd.md`, `VERSAO_TERMOS` 2026-12-04, `.env.example` (`TURNSTILE_SECRET_KEY`, `LISTA_ESPERA_SEGREDO`, `LISTA_ESPERA_SEGREDO_ANTERIOR`).

## Testes executados: o que foi real e o que foi simulado

| Teste | Contra o quê | Resultado |
|---|---|---|
| `npm test` | real (Node, código do repositório) | 178/178, sendo 15 testes da lista em `lista-espera.test.ts` |
| `npm run lint`, `npx next typegen`, `npx tsc --noEmit`, `npm run build` | real | sem erros |
| `supabase/testes/lista_espera_teste.sql` | **Postgres 16 local real** com papéis e *default privileges* do Supabase **simulados** e `pg_cron` **simulado** | todas as asserções passaram: migração rodada 2x, 1 job, privilégios, RLS, `search_path`, limite por chave, teto global, transação desfeita em dado inválido, janela, elegibilidade, marcação, renovação, saída por id e por e-mail, limpeza com relógio controlado. Prova de que as asserções funcionam: trocar uma expectativa faz o script parar com `ERROR: 6ª da mesma chave passou` |
| `lista_espera_concorrencia.sh` | Postgres local real, 20 conexões simultâneas | 1 `nova`, 19 `existente`, 1 linha |
| Ponta a ponta (`next start`) | site real compilado. **Siteverify simulado** e **PostgREST simulado** por um preload de `fetch`, não versionado; as RPCs rodam o SQL real no Postgres local | inscrição 200 igual para novo e repetido; 6ª = 429 **mesmo trocando `x-real-ip` a cada pedido**; e-mail inválido = 400 com `campo: "email"`; saída por e-mail 200 neutra, também para e-mail inexistente; CAPTCHA recusado = 400; token assinado com o **segredo anterior** = 200; log do servidor sem e-mail, token ou segredo (0 ocorrências) |
| Navegador (Chromium, Playwright) | site local; **Turnstile simulado**, página de teste temporária, não versionada, porque a home é do T51 | só teclado em 390 px e 1366 px: foco no e-mail, erro com `aria-invalid` e foco no campo, foco na caixa sem aceite, link da política depois da caixa, foco na confirmação. Link do aviso: abrir não faz POST e o `#t=` some da barra; "Confirmar saída" apaga. Saída por e-mail apaga. Prints em `telas-site/t49/` nos arquivos do projeto |
| Cloudflare Turnstile real, Supabase real, logs reais da Vercel | **não executado** | o ambiente bloqueia `challenges.cloudflare.com` e o Supabase (proxy). O SQL não foi aplicado (briefing) e nenhum e-mail foi enviado |
| Leitor de tela real (NVDA/VoiceOver) | **não executado** | conferidos rótulos, `role=alert`/`role=status` e foco |

## Rollback

- **Código:** reverter o merge do PR #58 (`git revert -m 1 <merge>`). Nada mais no site depende destes arquivos, e a home não usa o componente até o T51.
- **Desligar sem reverter:** apagar `TURNSTILE_SECRET_KEY` ou `LISTA_ESPERA_SEGREDO` na Vercel e fazer redeploy. As rotas passam a responder 503, o formulário diz "indisponível" e a calculadora segue normal. A saída por link continua só com `LISTA_ESPERA_SEGREDO`.
- **Banco:** a migração só cria objetos novos. Para desfazer no SQL Editor, apagar antes os dados, se ainda houver inscrições (LGPD):
  ```sql
  select cron.unschedule(jobid) from cron.job where jobname = 'limpar_lista_espera';
  drop function if exists public.lista_espera_inscrever(text, text, text, text, integer, integer, interval),
    public.lista_espera_sair(uuid), public.lista_espera_sair_email(text, text, integer, integer, interval),
    public.lista_espera_para_aviso(timestamptz), public.lista_espera_marcar_avisado(uuid[], timestamptz),
    public.lista_espera_limpar(timestamptz), public.lista_espera_contar(text, interval), public.lista_espera_chave_global(text);
  drop table if exists public.lista_espera, public.lista_espera_limite;
  ```

## Limitações e pendências

- Prova contra os serviços reais depois do SQL e das variáveis: domínio do widget no Siteverify, gravação no Supabase, ausência de dados pessoais nos logs reais da Vercel e do Supabase.
- Posse do e-mail não comprovada; confirmação dupla é Decisão do T49.
- Contagem de adesão espera o contrato do T53. Ligar o botão da home é do T51.
- O texto do e-mail de aviso, operação futura, deve ter o link de saída e a frase "se não foi você".
