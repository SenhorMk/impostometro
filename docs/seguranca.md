# Segurança do site

Três revisões: a "severa" de 27/11/2026, antes de abrir a assinatura; a segunda, de 01/12/2026, depois do login com senha e da área da conta; e a terceira, de 10/12/2026 (logo abaixo), depois da API, dos conectores de IA e das chaves de API. Cobre o código da `main`, o PR #6 (histórico e funil, cujas tabelas já estão no banco) e a configuração real do Supabase (lida sem alterar nada). Este arquivo explica **o que foi olhado, o que foi corrigido, o que o Mateus precisa fazer nas contas e o que ficou para depois**.

Como ler as gravidades: **Alta** = alguém consegue tirar dinheiro, acesso ou dados de outra pessoa; **Média** = dá prejuízo ou abuso, mas sem dados de terceiros; **Baixa** = endurecimento, boa prática.

## Revisão de 10/12/2026 (terceira revisão, T71)

Desde a segunda revisão entraram a API pública e o MCP público (T65), o conector de IA com login por OAuth (T67), as chaves de API (T68), as pendências com aprovação humana (T69) e o Imposto Seletivo (T70). Esta revisão olhou tudo isso com o método da [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) (controle de acesso, autenticação, entrada de dados, limites, segredos) e com a skill pública `security-best-practices` (catálogo `openai/skills`) como roteiro. Nenhuma skill específica de testes de segurança existia no catálogo de skills do Mateus.

### O que foi testado e passou

| Ataque | Como foi testado | Resultado |
|---|---|---|
| Assistente gravando ou apagando direto no banco (PostgREST) com o token dele | todos os SQLs rodados num Postgres local (PGlite) com token de assistente simulado (`client_id`) | apagar cálculo: 0 linhas; criar chave de API: `permission denied`; registrar download de dados: recusado |
| Assistente vendo empresa que a pessoa não liberou | leitura de cada ferramenta privada (`agentes-conta.ts`): todas filtram por `empresaLiberada` e conferem `podeUsar` | ok; "sem empresa" também fica de fora quando a pessoa escolheu só algumas |
| Assistente aprovando o próprio pedido, mudando as próprias permissões ou criando chave | rotas `/api/conta/aprovacoes`, `/assistentes`, `/chaves`, `/pendencias` | recusam token de assistente (403) |
| Assistente trocando senha ou e-mail na API de login do Supabase (risco anotado no T67) | código atual do Supabase Auth (`internal/api/api.go`) | só `GET /user` aceita token de cliente OAuth; `PUT /user` (senha, e-mail), 2FA, identidades e sair recusam. **Conferir uma vez em produção depois de ligar o OAuth** (abaixo) |
| Golpe com "assistente" falso (registro dinâmico deixa qualquer um se registrar com o nome "Claude") | tela `/oauth/consent` | mostrava nome e endereço de volta; agora também **alerta** quando o endereço não é do Claude nem do ChatGPT (item 2) |
| Chave de API adivinhada ou vazada | `chaves-api*.ts` | 40 caracteres aleatórios, só o sha-256 no banco, limite por IP antes de ir ao banco, revogação na hora |
| XML malicioso pelo conector (XXE, bomba, enorme) | mesmo leitor da tela (`nfe.ts`): DOCTYPE/ENTITY recusados antes de ler; 20 arquivos e 3 MB por mensagem | ok |
| Corpo gigante e pedidos em massa | varredura automática de todas as rotas (item 4) | todas leem o corpo com limite; toda rota que trabalha tem limite por minuto, além do Firewall da Vercel (100/min por IP em `/api`) |
| RLS e funções do banco | Security Advisor do Supabase de produção (10/12) + varredura dos SQLs | RLS em todas as tabelas; funções `security definer` com `search_path` fixo; avisos restantes são de propósito (funções da própria pessoa; `contar_evento` do funil) |
| Segredos | todo o histórico do git procurando chaves do Asaas, Supabase, Resend e JWT | nada |
| Dependências | `npm audit --omit=dev` | 0 falhas |

### O que foi achado e corrigido neste PR

| # | Gravidade | Problema | Correção |
|---|---|---|---|
| 1 | Média | **Token de assistente de IA entrava nas rotas de assinatura e de importação.** As rotas novas recusavam, mas `/api/assinatura` (ver, assinar, **cancelar**) e a importação usavam `usuarioDoPedido`, que aceitava qualquer token da conta. Um assistente autorizado (ou um falso que a pessoa autorizasse) podia cancelar a assinatura ou ver o status dela, que o banco esconde dele. | `usuarioDoPedido` (`supabase-servidor.ts`) agora só aceita a **sessão do site**: token com `client_id` é recusado antes de ir ao Supabase. Vale para toda rota atual e futura. Teste em `seguranca-tokens.test.ts`. |
| 2 | Baixa | **Tela de autorização não alertava sobre assistente desconhecido.** O nome do aplicativo é escolhido por quem o registra. | Alerta em destaque quando o endereço de volta não é `claude.ai`, `claude.com`, `anthropic.com`, `chatgpt.com` ou `openai.com` (`destinoConhecido` em `agentes-permissoes.ts`). |
| 3 | Baixa | **Assistente podia chamar `registrar_dados_baixados`** (criaria registro falso de "baixou os dados" na LGPD) e **`minha_conta_tem_senha`**. | Entraram no SQL do T67 (ainda não aplicado, então **não há passo novo**): as duas recusam token de assistente. |
| 4 | Baixa (processo) | Nenhum teste impedia alguém de esquecer RLS, limite de pedidos ou a recusa do token de assistente numa rota nova. | Testes automáticos novos na CI (abaixo). |

### Testes automáticos de segurança (rodam em todo PR)

- `site/src/lib/seguranca-varredura.test.ts`: lê o código e os SQLs e quebra se uma tabela nova ficar sem RLS, uma função `security definer` sem `search_path`, dado de conta sem `on delete cascade`, uma função sensível sem a recusa ao assistente, uma rota lendo o corpo sem limite de tamanho, uma rota sem limite de pedidos (exceções listadas com o motivo), uma rota da pessoa sem `usuarioDoPedido`, `eval`, HTML cru fora do lugar conhecido, chave secreta em componente do navegador, `.env` no git ou chave com cara de real no código.
- `site/src/lib/seguranca-tokens.test.ts`: token de assistente recusado nas rotas da pessoa; quais endereços contam como assistente conhecido.
- CI `site.yml`: `npm audit --omit=dev --audit-level=high` em todo PR (e roda também quando muda um SQL).
- CI nova `codeql.yml`: análise de segurança do GitHub (CodeQL, consultas `security-extended`) em todo PR e toda segunda, mais `npm audit` semanal. Achados na aba **Security > Code scanning** do repositório.

### Depois de ligar o OAuth Server (uma conferência, faço eu pelo navegador)

Com o conector com login funcionando, conferir que o token do assistente recebe erro em `PUT /auth/v1/user` (trocar senha/e-mail). Se o Supabase aceitar, a saída é o site emitir os próprios tokens. **Ordem certa:** rodar o SQL do T67 **antes** de ligar o OAuth Server (senão, por alguns minutos, um token de assistente gravaria no banco).

### Riscos aceitos

- **Injeção de instrução pelo conteúdo das notas:** o texto de um XML (descrição de produto, por exemplo) vai para o assistente e pode tentar dar ordens a ele. Por isso nenhuma ferramenta muda nada sozinha: guardar e apagar passam pela aprovação da pessoa no site (T69).
- Limite por minuto do código vale por instância; a barreira global é o Firewall da Vercel.
- O funil (`contar_evento`) aceita visitante de propósito; inflar o número não expõe dado.
- Proteção contra senha vazada do Supabase segue desligada (plano Pro).

## Revisão de 01/12/2026 (segunda revisão, T47)

Desde a primeira revisão entraram a LGPD (#36), o histórico com linha do tempo (#41), o login com senha e código (#46), a área da conta com troca de e-mail, sessões e cobranças (#48), a marca (#49) e a comparação (#51). Esta revisão olhou o que mudou e repassou o resto. Desta vez houve **testes contra a produção** (só leituras e pedidos que não mudam nada), feitos de dentro do navegador, na página do site.

### O que foi testado e passou (nada a corrigir)

| Ataque clássico | Como foi testado | Resultado |
|---|---|---|
| Ler ou gravar dados de outra conta (IDOR) | banco de produção: permissões e regras (RLS) de todas as 10 tabelas e 1 visão; e, com a chave pública, tentar ler/gravar cada tabela | RLS ligada em tudo; cada conta só vê as próprias linhas; visitante recebe "permission denied" em todas as tabelas e funções sensíveis |
| Chamar funções do banco que não deveria | com a chave pública: `apagar_minha_conta`, `apagar_contas_inativas`, `registrar_lgpd`, `contar_evento('assinatura')` | todas recusadas (42501) |
| Usar a parte paga de graça | `/api/calcular-lote` com 21 notas na prévia; `/api/assinatura` sem login e com token falso; regras do `MODO_ACESSO` no código | prévia barra em 20 notas (413); sem login = 401; token forjado (inclusive dizendo ser `service_role`) = 401; segredo faltando nunca abre a importação |
| Webhook falso do Asaas | `POST /api/asaas/webhook` sem token e com token chutado | 401 nos dois |
| Link de login levando para site de golpe (open redirect) | link de login do Supabase com `redirect_to` para `example.com`, para um `*.vercel.app` qualquer e para `calculareforma.mkautobots.site.example.com` | os três caem no nosso site, não no endereço de fora; o código do site não tem nenhum redirecionamento que aceite endereço vindo da URL |
| Descobrir se um e-mail tem conta (enumeração) | leitura do código de entrar, criar conta, esqueci a senha e trocar e-mail | todas as mensagens são iguais para "tem conta" e "não tem conta" |
| Injeção (SQL, filtro do banco) e XSS | entradas com `'--`, `<script>`, `__proto__`, `constructor`; busca no código por `innerHTML`, `eval`, filtros montados com texto | tudo validado ou recusado; o único `dangerouslySetInnerHTML` (dados estruturados do Google) escapa o `<` |
| XML malicioso (XXE, "XML bomba", "zip bomba", arquivo enorme) | testes automáticos (`seguranca.test.ts`) | recusados; o XML é lido só no navegador e nunca vai ao servidor |
| CSRF | leitura das rotas | as rotas usam `Authorization: Bearer`, não cookie: outro site não consegue agir em nome da pessoa |
| Cabeçalhos | resposta real de produção | CSP, HSTS (2 anos), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` presentes |
| Segredos vazados | todo o histórico do git (102 commits), o JavaScript que vai para o navegador (build com segredos "isca") e arquivos expostos (`/.env`, `/.git/config`, mapas de código) | nenhum segredo no git nem no navegador; `/.env` e `/.git` dão 404; mapas de código não são publicados |
| Corpo gigante | `/api/calcular` com 10 KB | 413 |
| Dados pessoais em logs | busca em todos os `console.*` do servidor e logs de erro da Vercel da última hora | só um caso (abaixo, corrigido); logs de produção vazios de erros |
| Dependências | `npm audit` | 0 no que vai para o site; 1 crítica só em ferramenta de desenvolvimento (corrigida) |

### O que foi achado e corrigido neste PR

| # | Gravidade | Problema | Correção |
|---|---|---|---|
| 1 | Média | **Webhook aceitava atraso, estorno e cancelamento só pelo token.** Se o token vazasse, alguém que soubesse o id da assinatura de outra pessoa podia suspender ou cancelar o acesso dela com um aviso falso (o pagamento já era conferido desde nov/2026). | Todo aviso que muda a assinatura agora é **conferido no próprio Asaas**: a cobrança tem que estar mesmo atrasada/estornada e ser daquela assinatura; o cancelamento só vale se o Asaas disser que a assinatura acabou. `webhook/route.ts`, `avisoConfere` em `assinatura.ts`. |
| 2 | Baixa | **Aviso de pagamento antigo reenviado reativava assinatura suspensa por estorno** (precisa do token). | Suspensa só volta com pagamento que estende o acesso. `aplicarEvento`. |
| 3 | Baixa | **Histórico: quem chamasse o banco direto podia mandar a data do cálculo** e furar o limite de 30 gravações por minuto (o teto de 2.000 cálculos e 100 MB continuava valendo). | SQL novo: o banco sempre define a data e o id. |
| 4 | Baixa | **Perfil: a data do aceite dos termos podia ser escolhida** por quem chamasse o banco direto. | SQL novo: o banco sempre define as datas. |
| 5 | Baixa | **Sentry podia receber o código do link de login/senha** (fica no endereço por um instante). Ainda não há Sentry ligado, mas ficaria assim que ligasse. | O endereço vai sem nada depois de `?` e `#`, também no rastro de navegação. `monitoramento.ts`. |
| 6 | Baixa | **Log do servidor com a chave da nota fiscal** quando um cálculo do lote falhava. A chave contém o CNPJ (ou CPF) de quem emitiu. | O log não leva mais a chave. `lote.ts`. |
| 7 | Baixa | `cross-spawn` com falha crítica, mas só no Windows e só em ferramenta de desenvolvimento (não vai para o site). | `npm audit fix` (só o `package-lock.json`). |

Testes novos em `seguranca.test.ts` (aviso falso de atraso, estorno e cancelamento; aviso de outra assinatura; reativação por aviso antigo; endereço limpo no Sentry). SQL testado num Postgres local (PGlite), inclusive rodando duas vezes.

### O que falta (depende do Mateus; passos no `PARA-FAZER-MATEUS.txt`)

| Gravidade | O quê | Por quê |
|---|---|---|
| ✅ Feito | **Regra de limite no Firewall da Vercel**: publicada em 01/12/2026 e conferida pela ferramenta da Vercel (`/api/*` menos o webhook, 100 pedidos por minuto por IP, janela fixa) | o limite do código vale por instância; um ataque espalhado passa. O Firewall é a barreira de verdade e tem regra grátis |
| ✅ Feito | **CAPTCHA no login** (Cloudflare Turnstile, grátis): ligado em 01/12/2026. Código em `site/src/components/Captcha.tsx` (entrar, criar conta, link/código e "esqueci a senha" mandam o token); `TURNSTILE_SITE_KEY` na Vercel; no Supabase, provedor **Cloudflare Turnstile** com a chave secreta do mesmo widget. Conferido por fora: sem a verificação, senha, link/código e "esqueci a senha" voltam `captcha_failed` | um robô não consegue mais testar senhas nem pedir e-mails de login para terceiros em massa |
| Média | **2FA** no GitHub, Vercel, Supabase, Asaas e Resend | quem entra numa dessas contas tem a chave do cofre |
| ✅ Feito | **Rodar o SQL** `20261201200000_revisao_seguranca_2.sql` (gatilhos conferidos no banco em 01/12) | itens 3 e 4 acima |
| Baixa | **Alertas do GitHub** (Dependabot e Secret scanning, grátis em repositório público) | avisam sozinhos de dependência vulnerável ou segredo commitado por engano. O repositório é **público**: o código pode ser lido por qualquer pessoa (por isso nada de segredo nele, o que foi conferido) |
| Baixa | **Proteger a `main`** exigindo a CI verde (não deu para conferir daqui) | ninguém sobe código sem os testes |
| Baixa | **Chaves antigas do Supabase** (`anon` e `service_role` no formato JWT) ainda ativas | se a Vercel usa só as chaves novas (`sb_publishable_...` e `sb_secret_...`), desligar as antigas tira uma porta a mais. Conferir antes, senão o site para |
| Baixa | **Proteção contra senhas vazadas** (Supabase) desligada | recurso do plano Pro; com o plano grátis, a regra de senha do site (8+ caracteres, letras e números, sem as mais comuns) segura parte |

### O que não foi testado contra a produção, e por quê

- **Pagamento de verdade e webhook com token certo:** o site está em `MODO_ACESSO=previa` e o token não deve sair da Vercel. Coberto por testes automáticos e pela jornada do sandbox (T14).
- **Força bruta de senha e de código de 6 números:** testar dispararia o bloqueio do Supabase e e-mails reais. O Supabase limita tentativas por IP e o código vence; o CAPTCHA acima fecha a porta.
- **Ler ou mudar dados com uma conta logada de outra pessoa:** não usamos a conta de ninguém. O isolamento foi conferido nas regras do banco e em 01/12 com uma transação desfeita (diário de 01/12, issues).

### Limitações que continuam (conhecidas e aceitas)

- CSP com `'unsafe-inline'` nos scripts (exigência do Next sem deixar todas as páginas dinâmicas). O login fica guardado no navegador (padrão do Supabase): um XSS roubaria a sessão. Por isso o cuidado com XSS acima.
- O funil de visitas pode ser inflado por um visitante (sem dado pessoal).
- A pessoa consegue mudar os números do **próprio** histórico chamando o banco direto (não afeta ninguém nem a cobrança).

## Primeira revisão (27/11/2026)

### 1. O que estava bom (não mudou)

- **RLS em todas as tabelas.** Conferido no banco de produção: `perfis`, `empresas`, `assinaturas`, `calculos`, `asaas_eventos`, `funil_diario` e `buscas_sem_resultado` têm RLS ligada e permissões mínimas. Cada conta só lê as próprias linhas; ninguém de fora lê `asaas_eventos`, `funil_diario` ou `buscas_sem_resultado`. A pessoa logada só **lê** a própria assinatura (quem grava é o servidor).
- **Chave secreta só no servidor.** `SUPABASE_SECRET_KEY`, `ASAAS_API_KEY`, `ASAAS_API_KEY_SANDBOX`, `Token_Autenticacao` e `Token_Autenticacao_Sandbox` só aparecem em rotas de API. O `next.config.ts` só repassa ao navegador a URL e a chave **publicável** do Supabase. Nenhum segredo no histórico do git (procurado em todos os commits).
- **Login sem senha** (link por e-mail ou Google, com PKCE). As rotas conferem o token com o Supabase (`auth.getUser`), não confiam no que o navegador diz.
- **Webhook com token** comparado em tempo constante.
- **XML lido no navegador**: o arquivo da nota nunca chega ao servidor. O leitor (`fast-xml-parser`) não busca arquivos nem endereços externos, então XXE "clássico" não acontece.
- **Sem CSRF**: as rotas usam `Authorization: Bearer`, não cookie, então outro site não consegue fazer pedidos em nome da pessoa.
- **Dependências**: `npm audit` sem nenhuma vulnerabilidade conhecida (27/11/2026).

### 2. O que foi corrigido no PR #28

| # | Gravidade | Problema | Correção |
|---|---|---|---|
| 1 | Alta | **Webhook confiava só no token.** Se o token vazasse (log, print, ex-funcionário), qualquer um mandaria "pagamento confirmado" e liberaria acesso grátis. | Aviso de pagamento confirmado agora é **conferido no próprio Asaas** com a chave da API (`GET /payments/{id}`): a cobrança tem que estar paga e ser daquela assinatura. A data usada é a do Asaas. `site/src/app/api/asaas/webhook/route.ts` |
| 2 | Alta | **Cobrança dupla.** Dois cliques em "Assinar" ao mesmo tempo, ou assinar de novo com uma assinatura atrasada/pendente sem link, criavam uma segunda assinatura no Asaas e a primeira continuava cobrando sem o site saber. | Antes de criar, encerra no Asaas a assinatura antiga que ainda está viva. A gravação só vale se a linha não mudou desde a leitura; quem perde a corrida cancela no Asaas o que acabou de criar. `site/src/app/api/assinatura/route.ts` |
| 3 | Alta | **Apagar a conta sem cancelar a assinatura.** O cancelamento era feito pela tela; chamando o banco direto (ou numa falha no meio) a conta sumia e o Asaas continuava cobrando, sem o site conseguir mais cancelar. | O banco agora **recusa** apagar a conta enquanto a assinatura estiver viva (SQL novo). O cancelamento também cobre o caso "voltou a assinar e a cobrança nova ainda está aberta". |
| 4 | Média | **Aviso repetido ao mesmo tempo** podia ser processado duas vezes (conferia e só depois gravava). | Primeiro **reserva** o id do aviso; só quem reservou processa. Se der erro no meio, solta a reserva para o Asaas reenviar. |
| 5 | Média | **Sem limite de pedidos (rate limit).** Um robô podia martelar `/api/calcular`, a busca, o lote e a assinatura (cada assinatura cria coisas no Asaas). | Limite por minuto por IP (e por conta nas rotas logadas): calcular 60, busca 120, códigos 120, lote 60 por IP e 30 por conta, assinatura 10 por IP e 5 por conta. Responde 429 "espere um minuto". `site/src/lib/limite.ts`. Ver limitação na seção 4. |
| 6 | Média | **Corpo do pedido sem limite de tamanho.** | Cada rota lê no máximo o necessário (calcular 4 KB, assinatura 2 KB, webhook 64 KB, lote 4 MB) contando os bytes de verdade. Responde 413. |
| 7 | Média | **Funil falsificável.** Qualquer visitante podia chamar `contar_evento('assinatura')` com a chave publicável e inflar as vendas no relatório. | No SQL novo, "assinatura" e "cancelamento" só o servidor soma. |
| 8 | Média | **Histórico enchendo o banco.** Até 2.000 cálculos de 5 MB por conta = 10 GB por conta, gravados pelo navegador. | Teto de 100 MB por conta e 30 gravações por minuto, com trava para pedidos simultâneos (SQL novo). |
| 9 | Média | **Tabela de buscas sem resultado aberta para inserir** com a chave publicável (que é pública): dava para encher sem limite. | Teto de 2.000 registros por dia no banco (SQL novo) e no máximo 20 por IP por hora no site. |
| 10 | Média | **"XML bomba" e "zip bomba"** travando o navegador de quem importa (ex.: um .zip de 1 KB que vira 10 GB). | XML com `DOCTYPE`/`ENTITY` é recusado antes de ler (nota fiscal nunca tem). O .zip é conferido pelo índice antes de descompactar: até 10 MB por XML, 2.000 XMLs e 300 MB no total. `site/src/lib/nfe.ts` |
| 11 | Baixa | **Sem cabeçalhos de segurança.** | CSP, HSTS, `X-Frame-Options: DENY` (ninguém põe o site num iframe para enganar cliques), `nosniff`, `Referrer-Policy`, `Permissions-Policy` e sem `X-Powered-By`. `site/next.config.ts` |
| 12 | Baixa | Link de pagamento aceito de qualquer endereço. | Só aceita `https://` do Asaas (`asaas.com` e subdomínios). |
| 13 | Baixa | Validação de entrada: município, número do item, quantidade e unidade sem faixa. | Faixas conferidas em `/api/calcular` e no lote. |
| 14 | Baixa | CI com permissões padrão do GitHub e `.env` fora do `.gitignore` da raiz. | `permissions: contents: read` nos dois workflows; `.env` e `.env.*` ignorados na raiz. |

Testes novos em `site/src/lib/seguranca.test.ts` (limite, corpo grande, link do Asaas, XML bomba, XXE e zip bomba). O SQL novo foi testado num Postgres local (PGlite) com as migrações reais, simulando visitante, conta logada e servidor.

#### O que cada cabeçalho faz (resumo)

- **Content-Security-Policy**: lista de onde a página pode carregar scripts e falar com servidores. Se alguém conseguir injetar um `<script src="site-malicioso">`, o navegador bloqueia. Liberados: o próprio site, o Supabase do projeto e o Sentry (PR #6). Nas prévias da Vercel também a barra de comentários (`vercel.live`).
- **Strict-Transport-Security**: o navegador passa a usar só HTTPS no domínio por 2 anos.
- **X-Frame-Options / frame-ancestors**: proíbe colocar o site dentro de outro site.
- **Referrer-Policy**: outros sites só veem o domínio de onde a pessoa veio, não o endereço completo.
- **Permissions-Policy**: câmera, microfone, localização etc. desligados.

### 3. O que o Mateus precisa fazer (também em `PARA-FAZER-MATEUS.txt`)

1. **Rodar o SQL** `supabase/migrations/20261127210000_revisao_seguranca.sql` no SQL Editor do Supabase (pode rodar de novo sem problema). Sem ele, os itens 3, 7, 8 e 9 não valem.
2. **Token do webhook forte**: pelo menos 32 caracteres aleatórios (por exemplo, gerado por um gerenciador de senhas). Nunca colar no chat.
3. **Supabase > Authentication > URL Configuration**: deixar em "Redirect URLs" só os endereços usados (o do site, as prévias do seu time na Vercel e `localhost`). Nada de `*` sozinho.
4. **Supabase > Authentication > Rate Limits**: conferir que o envio de e-mails está limitado (o padrão é baixo; manter).
5. **Verificação em duas etapas (2FA)** nas contas do GitHub, Vercel, Supabase e Asaas. Quem entrar numa delas tem a chave do cofre.
6. **Vercel > projeto > Firewall > Rate Limiting** (se o plano permitir): uma regra para `/api/` com uns 100 pedidos por minuto por IP. É a barreira **global**; a do código vale só por instância.
7. **GitHub > Settings > Branches**: proteger a `main` exigindo a CI verde antes do merge.

### 4. Limitações conhecidas e próximos passos

- **Rate limit na memória.** Cada instância da Vercel conta separado, então um ataque distribuído passa. Resolve com a regra do Firewall (item 6) ou, no futuro, um contador no Upstash/Redis.
- **CSP com `'wasm-unsafe-eval'` (T60, 06/12/2026).** A leitura da foto da nota roda o Tesseract (e, sem leitor de QR no navegador, o zxing-wasm) em WebAssembly no navegador, e o navegador só compila WebAssembly com essa permissão. Ela **não** libera `eval()` nem `new Function()` de JavaScript, e os arquivos `.wasm.js` e o modelo só podem vir do próprio site (`script-src 'self'`, `connect-src 'self'`). O worker do OCR nasce de um `blob:` (já permitido em `worker-src`). A câmera não usa `getUserMedia` (o `<input type="file">` abre a câmera do sistema), então `Permissions-Policy: camera=()` continua.
- **CSP com `'unsafe-inline'` nos scripts.** O Next precisa de scripts inline; a alternativa com "nonce" obriga todas as páginas a serem geradas a cada visita (mais lento e mais caro). Ainda assim a CSP bloqueia scripts de outros domínios. Futuro: testar o SRI experimental do Next.
- **CAPTCHA no login.** Ligado em 01/12/2026 (ver tabela acima). Se um dia o login travar com `captcha_failed (invalid-input-response)` nos registros do Supabase, a chave secreta no Supabase não é do mesmo widget da `TURNSTILE_SITE_KEY`, ou o provedor está como hCaptcha. Foi o que aconteceu na primeira tentativa.
- **Funil**: um visitante ainda consegue inflar "visita", "cálculo grátis" e "cadastro". Não há dado pessoal envolvido; aceito para manter o funil sem cookies.
- **Histórico gravado pelo navegador**: a pessoa consegue alterar os números do **próprio** histórico. Não afeta ninguém nem a cobrança, mas o histórico não serve como prova.
- **Lote pesado**: um assinante pode mandar 50 notas de 990 itens por pedido. O limite por conta e o tempo máximo da Vercel seguram; se virar problema, limitar o total de itens por pedido (exige mudar o importador).
- **PR #6 já juntado**: as linhas do funil no webhook foram mantidas, agora depois da gravação conferida (só contam quando a assinatura muda de verdade).
