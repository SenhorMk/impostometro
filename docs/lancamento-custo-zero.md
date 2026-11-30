# Lançar com custo zero (T44)

Plano para colocar o site no ar **hoje (30/11) ou amanhã (01/12/2026)** sem gastar nada, e começar a divulgar com conteúdo orgânico. Reinvestir só quando entrar dinheiro.

Este arquivo diz **o que fazer e em que ordem**. A lista de critérios com evidência continua em [`lancamento.md`](lancamento.md) (T39). Quando um passo daqui for feito, marque lá também.

## 1. A decisão em uma frase

**Lançar hoje a calculadora grátis + lista de espera** (Marco A do [`lancamento.md`](lancamento.md)). A **cobrança fica para depois**, quando o login, o pagamento de teste e os planos estiverem resolvidos (Marco B). Motivos:

- A calculadora grátis já funciona em produção e é o que traz gente pelo Google e pelas redes.
- Cobrar hoje exigiria pagar planos (Vercel Pro) e testar o Asaas de ponta a ponta. Não cabe em R$ 0 nem em um dia sem risco.
- Quem chega agora entra na lista (cria conta) e recebe o aviso quando a assinatura abrir. Isso mede interesse real antes de gastar.

## 2. O que custa zero e o que deixa de ser zero

Conferido em 30/11/2026 nas páginas oficiais (links na seção 8).

| Serviço | Para quê | Grátis até | Quando passa a custar |
|---|---|---|---|
| **Vercel Hobby** | hospedar o site | 100 GB de tráfego e 1 milhão de execuções por mês | O Hobby é para uso **não comercial**. Na primeira cobrança: Vercel Pro (US$ 20/mês) **ou** mudar para uma hospedagem grátis que aceite uso comercial (Suposição: Netlify ou Cloudflare; conferir os termos antes) |
| **Vercel Web Analytics** | contar visitas e de onde vêm (novo neste PR) | 50 mil eventos por mês | Passou disso, a contagem pausa até o mês seguinte. Não cobra nada |
| **Supabase Free** | banco e login | 500 MB de banco, 50 mil contas ativas por mês (Suposição: conferir no painel) | Pausa depois de 7 dias **sem uso** e não faz backup diário. Pro: US$ 25/mês, quando houver assinantes |
| **Resend Free** | mandar o e-mail de login | 3.000 e-mails por mês, **100 por dia**, 3 domínios | Pro: US$ 20/mês, só se passar de 100 cadastros por dia |
| **Asaas** | cobrar a assinatura | sem mensalidade | Taxa por cobrança paga (cartão ~R$ 1,36 por R$ 29) |
| **Sentry Developer** | avisar erros | volume pequeno de erros (Suposição: 5 mil por mês) | Não precisa sair do grátis no MVP |
| **UptimeRobot Free** | avisar se o site cair | 50 monitores, checagem a cada 5 min, página de status pública | Não precisa sair do grátis |
| **Google Search Console e Bing Webmaster** | aparecer no Google e no Bing | grátis | Nunca |
| **ImprovMX Free** ou **Cloudflare Email Routing** | receber `contato@...` no seu Gmail | grátis (só encaminhamento) | Nunca, enquanto só encaminhar |
| **Domínio** | `calculareforma.mkautobots.site` (já é seu) | já pago | Um `.com.br` próprio custa ~R$ 40/ano: comprar com a primeira receita, junto com o nome final (T04) |

### Por que essas e não outras

| Precisa de | Escolhido | Alternativas internacionais avaliadas | Por quê |
|---|---|---|---|
| Medir visitas | **Vercel Web Analytics** | Google Analytics 4 (grátis, mas usa cookie e exige aviso de cookies pela LGPD, além de deixar a página mais lenta); Plausible (pago, a partir de ~US$ 9/mês); Umami Cloud (grátis, mas é mais um fornecedor) | Já está na mesma conta, sem cookie, sem aviso de cookies, 1 linha de código. O nosso funil no Supabase continua contando as etapas (visita, cálculo, cadastro...) |
| E-mail de login | **Resend** | Brevo (300 e-mails/dia grátis, mas o painel é mais confuso); SendGrid (Suposição: plano grátis encerrado em 2025); o e-mail embutido do Supabase | O e-mail embutido do Supabase **só manda para os membros da sua equipe** e no máximo 2 por hora: ninguém de fora consegue entrar. Resend é o mais simples de ligar no Supabase |
| Saber se caiu | **UptimeRobot** | Better Stack (grátis, 10 monitores) | Os dois servem; UptimeRobot já está no [`monitoramento.md`](monitoramento.md) |
| Feedback | **E-mail de sugestão** (já existe em `/contato`, T22) | Tally ou Typeform (formulário) | Sem ferramenta nova e sem dado pessoal novo. Só precisa do `CONTATO_EMAIL` |
| Onboarding | **O próprio site** (cálculo sem cadastro em 3 campos) | Ferramentas de tour (Intro.js, Userpilot) | O site já leva a pessoa direto ao cálculo; um tour agora atrasaria o lançamento |
| Status público | **Página de status do UptimeRobot** | Instatus, Better Stack | Grátis e já vem junto do monitor. Opcional |

## 3. Estado em 30/11/2026, 14h40 (Brasília)

Conferido pelo agente (Vercel e banco só em leitura, nenhum valor de chave aberto):

- Site no ar em <https://calculareforma.mkautobots.site>, último deploy de 28/11 (commit `6a77373`).
- **A produção ainda vende a assinatura no sandbox** (`/api/acesso` responde `"vendeAssinatura": true`). A variável `MODO_ACESSO` existe, mas foi criada depois do último deploy. O merge deste PR gera um deploy novo e resolve.
- **Nenhum dos 4 SQLs pendentes está no banco** (só existem as funções `apagar_minha_conta`, `contar_evento`, `limitar_calculos_por_conta`).
- **0 contas criadas**: o login por e-mail nunca foi testado com alguém de fora. Pelo limite do e-mail embutido do Supabase (só equipe, 2 por hora), hoje a lista de espera **não funcionaria** para o público.
- Funil: 39 visitas e 1 cálculo em 27/11; 2 visitas em 28/11.
- 7 PRs abertos (#32, #36 a #41) que conflitavam entre si. Este PR junta os 7 com os conflitos resolvidos (seção 5).

## 4. Ordem do lançamento (hoje e amanhã)

Cada passo diz quem faz e como conferir. Tempo estimado entre parênteses (Suposição: sem imprevistos).

### Hoje

1. **Rodar os 4 SQLs no SQL Editor do Supabase, nesta ordem** (Mateus, 10 min). Cópias em `supabase-contas/` na pasta do projeto. Todos podem rodar de novo sem problema.
   1. `20261127210000_revisao_seguranca.sql`
   2. `20261128120000_lgpd.sql`
   3. `20261128150000_funil_importacao.sql`
   4. `20261130120000_historico_linha_do_tempo.sql`

   Conferir: `select proname from pg_proc where proname in ('limitar_buscas_sem_resultado','aceitar_termos');` devolve 2 linhas.
2. **Fazer o merge deste PR** com o botão **"Create a merge commit"** (não "Squash"), para o GitHub marcar os 7 PRs antigos como incluídos (Mateus, 2 min). O deploy novo sai sozinho.

   Conferir: `/api/acesso` responde `"vendeAssinatura": false`.
3. **Ligar o Web Analytics na Vercel** (Mateus, 1 min): projeto `impostometro` → aba **Analytics** → **Enable**. Não precisa de redeploy.
4. **Criar o e-mail do produto** (Mateus, 15 min): `contato@mkautobots.site` (ou outro do domínio) encaminhando para o seu Gmail, pelo **ImprovMX** (grátis) ou, se o DNS do domínio estiver na Cloudflare, pelo **Cloudflare Email Routing**. Na Vercel, criar `CONTATO_EMAIL` com esse endereço e `CONTROLADOR_NOME` (Decisão do T40: você como pessoa física ou uma empresa sua). Depois, **Redeploy**.

   Conferir: o e-mail aparece em `/contato` e em `/privacidade`.
5. **Ligar o e-mail de login de verdade** (Mateus, 20 min):
   1. Criar conta grátis no **resend.com** e adicionar o domínio `mkautobots.site` (ou um subdomínio, ex.: `mail.mkautobots.site`). O Resend mostra 3 ou 4 registros DNS (SPF, DKIM): copiar no painel onde o domínio está registrado e esperar ficar **Verified**.
   2. No Resend, **API Keys** → criar uma chave só de envio. **Não cole a chave no chat.**
   3. No Supabase → **Authentication → Emails → SMTP Settings** → ligar **Custom SMTP**: host `smtp.resend.com`, porta `465`, usuário `resend`, senha = a chave do Resend, remetente `nao-responda@mkautobots.site`, nome `Calcula Reforma`.
   4. No Supabase → **Authentication → Rate Limits**: deixar "e-mails por hora" em **30** (cabe nos 100 por dia do Resend).
   5. No Supabase → **Authentication → URL Configuration**: Site URL `https://calculareforma.mkautobots.site` e, em Redirect URLs, `https://calculareforma.mkautobots.site/conta` (mais o `http://localhost:3000/conta` para testes). Nada de `*` sozinho.

   Conferir: entrar no site com um e-mail que **não** é da equipe do Supabase, receber o link e abrir a conta.
6. **Search Console e Bing** (Mateus, 10 min): em search.google.com/search-console, adicionar a propriedade **Prefixo do URL** `https://calculareforma.mkautobots.site`, escolher **Tag HTML** e copiar só o código de `content="..."`. Na Vercel, criar `GOOGLE_SITE_VERIFICATION` com esse código e fazer **Redeploy**. Voltar e clicar **Verificar**. Depois, em **Sitemaps**, enviar `sitemap.xml`. No Bing Webmaster, usar **Importar do Google Search Console** (ou a variável `BING_SITE_VERIFICATION`).
7. **Monitor e erros** (Mateus, 10 min, opcional para hoje): UptimeRobot vigiando `https://calculareforma.mkautobots.site/api/saude` a cada 5 min; Sentry grátis com o DSN em `SENTRY_DSN` ([`monitoramento.md`](monitoramento.md)).
8. **Teste final no celular** (Mateus ou agente): fazer um cálculo, entrar na lista de espera com um e-mail de fora, abrir a conta, apagar a conta de teste. Anotar o resultado no [`lancamento.md`](lancamento.md) (linha A4).

### Amanhã

9. **Começar a divulgação** (seção 6).
10. **Ligar 2FA** no GitHub, Vercel, Supabase, Asaas e Resend (segurança mínima, 10 min).
11. **Primeiro backup manual** do banco (Supabase Free não faz backup diário; passo a passo na parte 3 do [`monitoramento.md`](monitoramento.md)).

### Só quando for cobrar (Marco B)

Teste completo do Asaas no sandbox, teste real de R$ 1, revisão dos termos por advogado (T21), CBS de 2027 conferida depois de 15/12/2026, nome e preço finais (T04), e decidir Vercel Pro ou mudança de hospedagem. Lista completa no [`lancamento.md`](lancamento.md).

**Regra de reinvestimento** (Suposição, para o Mateus decidir): as primeiras receitas pagam, nesta ordem, (1) Vercel Pro ou a mudança de hospedagem, já que o Hobby não permite cobrar; (2) Supabase Pro (backup diário), quando houver dados de assinantes; (3) domínio próprio `.com.br`; (4) revisão do advogado e do contador.

## 5. Os 7 PRs abertos viraram um só

Os PRs #32, #36, #37, #38, #39, #40 e #41 estavam prontos, mas brigavam entre si (todos mexiam nos índices da documentação e dois mexiam no mesmo arquivo do histórico). Fazer o merge um por um travaria no segundo. Este PR junta os 7, nesta ordem: #36 (LGPD), #41 (T43), #32 (T34/T35), #37 (T27), #38 (T38), #39 (T22), #40 (T39), e resolve os conflitos:

- índices da documentação (`docs/README.md`, `docs/diario/README.md`, `docs/decisoes.md`, `docs/banco.md`): ficaram as linhas dos dois lados;
- `docs/backlog.md` e `docs/tickets/README.md`: tiradas as linhas repetidas de T22 e T39, ficando o status mais novo;
- `site/src/lib/historico.ts`: ficaram as duas importações (T43 e T35);
- `site/src/components/Importador.tsx`: ficou o resultado com as premissas (T35) mais a contagem do funil (T22);
- `docs/lancamento.md`: ficou a versão do T39.

Acréscimo pedido no T22: o botão do relatório (PDF e planilha, T27) agora soma a etapa `relatorio` do funil.

## 6. Conteúdo orgânico (sem verba)

Objetivo: levar empresário para a **calculadora grátis** e para a lista de espera. Regras do projeto valem aqui também: **nenhum número inventado** (todo valor mostrado em post sai de um cálculo feito no site, com print), sempre dizer que é estimativa e que o site **não é do governo**, e não usar "Receita", "gov" ou "Impostômetro" no nome.

### Onde

| Canal | Por quê | Formato |
|---|---|---|
| Instagram e TikTok (o mesmo vídeo) | empresário pequeno passa tempo aqui | vídeo curto de 30 a 60 s, tela do celular fazendo o cálculo |
| YouTube Shorts | o mesmo vídeo, e o YouTube aparece no Google | idem |
| LinkedIn | contadores e donos de empresa média | post de texto + print do resultado |
| Grupos de WhatsApp e Facebook de empresários do seu setor/cidade | confiança de quem já conhece você | mensagem curta com o link, sem spam |
| Google (artigos do site) | quem pesquisa "como calcular meu imposto 2027" | já existem 5 artigos e 50+ páginas por atividade; o Search Console mostra quais buscas trazem gente |

Ferramentas grátis: **CapCut** (editar vídeo), **Canva** (capas e prints), **Meta Business Suite** (agendar Instagram e Facebook), agendamento nativo do LinkedIn e do YouTube.

### Primeira semana (1 post por dia, reaproveitando o mesmo material)

| Dia | Tema | Gancho (primeiros 3 segundos) | Chamada |
|---|---|---|---|
| 1 | O que muda em 2027 | "Em 2027 começa a CBS. Você sabe quanto a sua empresa vai pagar?" | "Faça a conta grátis, sem cadastro: link na bio" |
| 2 | Cálculo ao vivo para um restaurante | "Fiz a conta da CBS de um restaurante em 20 segundos" (gravar a tela) | idem |
| 3 | Transparência | "De onde vem esse número? A calculadora mostra a lei e o artigo de cada redução" | idem |
| 4 | Simples Nacional | "Sou do Simples: a reforma me afeta?" (resumo do artigo do site) | link do artigo |
| 5 | Cálculo ao vivo para outro setor (pergunte nos comentários qual) | "Você pediu, eu calculei: [setor]" | idem |
| 6 | Calendário 2026–2033 | "A reforma não acontece de uma vez: o que muda em cada ano" | link do artigo da linha do tempo |
| 7 | Bastidores | "Fiz um site que usa a calculadora que o governo publicou como código aberto" (história do projeto) | "Entre na lista para quando abrir a importação de notas" |

Depois da primeira semana: repetir o formato que mais trouxe visitas (ver **Analytics → Referrers** na Vercel e o funil `select * from funil_semanal;`) e responder dúvidas dos comentários com vídeos novos.

### Como saber se está funcionando

- **Visitas por origem**: Vercel → Analytics → Referrers (instagram.com, google.com, l.facebook.com...).
- **Etapas**: `select * from funil_semanal;` no Supabase (visita → cálculo → cadastro). Como ler: [`funil.md`](funil.md). Com menos de 100 visitas por semana os números ainda não dizem muito.
- **Buscas no Google**: Search Console → Desempenho, depois de 1 a 2 semanas.

## 7. O que este PR implementa

| Item | Onde | Custo |
|---|---|---|
| Os 7 PRs juntos, com conflitos resolvidos | seção 5 | — |
| Medição de visitas sem cookie (Vercel Web Analytics), tirando tudo depois do `?` e do `#` do endereço antes de enviar (o link de login traz um código no endereço) | `site/src/components/MedicaoVisitas.tsx`, `site/src/app/layout.tsx` | grátis |
| Tag de verificação do Google e do Bing por variável | `site/src/app/layout.tsx`, `site/.env.example` | grátis |
| Medição de visitas na política de privacidade e no registro LGPD; `VERSAO_TERMOS` sobe para `2026-11-30` | `site/src/lib/privacidade.ts`, `docs/lgpd.md`, `site/src/lib/contas.ts` | — |
| Etapa `relatorio` do funil ligada nos botões do relatório | `site/src/components/ResultadoLote.tsx` | — |

Não foi criado nenhum recurso nas contas do Mateus. Tudo que depende de painel (Vercel, Supabase, Resend, Search Console) está na seção 4 e no `PARA-FAZER-MATEUS.txt`.

## 8. Fontes (conferidas em 30/11/2026)

- Vercel Web Analytics, limites: <https://vercel.com/docs/analytics/limits-and-pricing> ("50,000 events / month included"; no Hobby, a coleta pausa ao passar do limite, sem cobrança).
- Vercel Hobby: <https://vercel.com/docs/plans/hobby> e regras de uso justo <https://vercel.com/docs/limits/fair-use-guidelines>. O uso só não comercial do Hobby está nos termos da Vercel (<https://vercel.com/legal/terms>); já estava registrado no [`lancamento.md`](lancamento.md).
- Supabase, e-mail embutido e SMTP próprio: <https://supabase.com/docs/guides/auth/auth-smtp> ("not meant for production use"; só entrega para a equipe do projeto; 2 mensagens por hora; com SMTP próprio começa em 30 por hora, ajustável).
- Resend com Supabase: <https://www.resend.com/docs/knowledge-base/getting-started-with-resend-and-supabase> e preços <https://resend.com/pricing> (grátis: 3.000 e-mails por mês, 100 por dia, 3 domínios).
- Suposição (não conferido hoje, conferir antes de usar): limites grátis do Sentry, UptimeRobot, ImprovMX, Cloudflare Email Routing, Netlify e Cloudflare para uso comercial.
