# LGPD: como o site trata dados pessoais

Avaliação e registro feitos em 28/11/2026, quando o Mateus pediu que **todo o trabalho siga a LGPD (Lei 13.709/2018) e requisitos mínimos de segurança**. Este arquivo é, ao mesmo tempo:

1. o **registro das operações de tratamento** (art. 37), que a ANPD pode pedir;
2. a **regra para agentes e pessoas**: antes de criar uma tabela, um campo, um serviço novo ou um envio de dados, leia a seção 7.

A fonte única do inventário no código é `site/src/lib/privacidade.ts` (lida pela página `/privacidade` e pelo "Baixar meus dados"). Mudou um fluxo? Mude lá, aqui e suba `VERSAO_TERMOS` em `site/src/lib/contas.ts`.

**Suposição:** este texto é técnico e não substitui revisão de advogado (pendência do T21). Nenhuma revisão jurídica foi feita.

## 1. Avaliação: o que já estava bom e o que faltava

| Princípio (art. 6º) | Antes (27/11) | Agora |
|---|---|---|
| Finalidade e adequação | Cada dado tinha uso claro, mas a política não dizia a finalidade de cada um | Finalidade de cada tratamento escrita na política e aqui (T40) |
| Necessidade (minimização) | Bom: simulação sem dado pessoal, XML lido no navegador, cliente final descartado, CNPJ opcional, funil só com totais, buscas sem IP | Mantido; regra da seção 7 para não piorar |
| Livre acesso | Faltava: a pessoa não tinha como ver tudo o que guardamos | **Baixar meus dados** em Minha conta (T41) |
| Qualidade | Empresa editável | Mantido; a pessoa troca o e-mail sozinha em Minha conta → Acesso e segurança, confirmado nos dois endereços (T45) |
| Transparência | Política em rascunho, sem base legal, sem operadores, sem prazos completos, sem canal | Política reescrita com base legal, prazo, local e operadores de cada dado (T40) |
| Segurança e prevenção | Revisão severa no PR #28 (RLS, chaves só no servidor, limites, cabeçalhos) | Mantido; plano de incidente na seção 6 |
| Não discriminação | Não há decisão automatizada sobre pessoas | Mantido |
| Responsabilização | Faltava registro das operações e prova do aceite de cada versão | Este arquivo + histórico de aceites + contadores de pedidos atendidos (T41) |
| Retenção (art. 15 e 16) | Buscas 30 dias, avisos do Asaas 60 dias; contas sem prazo | Contas inativas há 24 meses apagadas sozinhas (T42) |

## 2. Registro das operações de tratamento (art. 37)

Controlador: **Decisão do T40** (quem é: o Mateus como pessoa física ou uma empresa dele, com CNPJ). Até lá, a página diz que a identificação será publicada antes de abrir as contas. Variável `CONTROLADOR_NOME` na Vercel.

| Tratamento | Titulares | Dados | Finalidade | Base legal | Retenção | Onde / operador |
|---|---|---|---|---|---|---|
| Simulação grátis | visitantes | atividade, valor, cidade (nenhum dado pessoal) | calcular | não é dado pessoal | não guarda; UF/cidade no navegador | Vercel `gru1` |
| Foto da nota (T60) | visitantes que escolhem uma foto | imagem do DANFE/cupom (pode ter CNPJ, CPF, nomes, endereços) e o texto lido dela | preencher a simulação, com conferência da pessoa | legítimo interesse; **não chega ao controlador** | não guarda: processada e descartada no aparelho | só no aparelho (Tesseract e zxing servidos pelo site); só os NCMs vão a `/api/codigos` |
| Buscas sem resultado | visitantes | termo buscado, versão, data | melhorar dicionário | legítimo interesse | 30 dias (cron diário) | Supabase `sa-east-1` |
| Funil | visitantes | total por dia e etapa | medir desistência | legítimo interesse (anônimo) | sem prazo (não identifica) | Supabase |
| Medição de visitas | visitantes | página sem parâmetros, origem, país, aparelho, tempo de carregamento; sem cookie | saber o que traz visitantes e se o site está rápido | legítimo interesse (não identifica) | prazo do Vercel Web Analytics e Speed Insights | Vercel (fora do Brasil) |
| Registros de acesso | visitantes | IP, data, página, navegador | segurança e rate limit | legítimo interesse | memória: 1 min; logs: prazo do plano Vercel/Supabase | Vercel, Supabase |
| Erros técnicos | visitantes | mensagem e página (sem PII) | corrigir falhas | legítimo interesse | prazo do plano Sentry | Sentry (fora do Brasil) |
| Lista de espera (T49, confirmação no T54) | visitantes que se inscrevem | e-mail normalizado, data, data da confirmação, hora do último e-mail de confirmação, versão do aceite, origem do formulário; chave HMAC diária do IP (sem o IP) para o limite | confirmar a posse do e-mail e mandar um único aviso de abertura da assinatura | **consentimento** (caixa não pré-marcada + clique no link do e-mail) | pendente: 2 dias; confirmada: 6 meses da confirmação (cron diário; vencida nunca é elegível ao aviso); saída apaga na hora; chave de limite: 1 dia | Supabase (`lista_espera`, `lista_espera_limite`); Cloudflare Turnstile (verificação); Resend (envio dos e-mails) |
| Conta | clientes | e-mail, senha opcional (só o código embaralhado do Supabase), datas, provedor de login | entrar e separar dados | contrato | até apagar; 24 meses sem acesso | Supabase Auth; provedor SMTP; Google (opcional) |
| Aceites | clientes | versão e data de cada aceite | provar o combinado | contrato | até apagar a conta | Supabase (`perfis`, `aceites_termos`) |
| Empresas (uma ou várias, T62) | clientes | apelido escolhido pela pessoa, UF, cidade, regime, CNPJ e razão social opcionais | preencher cálculos e separar histórico e relatórios por empresa | contrato | até apagar a empresa (apaga os cálculos dela) ou a conta | Supabase (`empresas`); empresa em uso só no navegador (`calcula-reforma:empresa-ativa`) |
| Histórico | clientes | resultados; nas notas: data, número, cidade, itens (sem cliente final; na NFS-e, a descrição oficial do serviço e não o texto livre) | reabrir, comparar e painel do mês (somas no navegador) | contrato | até apagar o cálculo ou a conta | Supabase (`calculos`) |
| Classificações confirmadas | clientes | CNPJ/CPF da empresa + NCM\|CFOP (ou NBS do serviço) → cClassTrib confirmado | não perguntar de novo na próxima importação | contrato | até limpar o navegador; apagar a conta limpa neste navegador | só no navegador (`calcula-reforma:classificacoes:<empresa>`), nunca enviado |
| Assinatura | clientes | ids do Asaas, situação, valor, validade; no Asaas: nome, CPF/CNPJ, e-mail | cobrar e liberar acesso | contrato; no Asaas também obrigação legal | site: até apagar; Asaas: prazo legal (em geral 5 anos) | Supabase (`assinaturas`), Asaas |
| Registro de atividades (T48) | clientes e visitantes barrados | tipo de ação, data, aparelho/navegador resumidos, IP mascarado (/24 ou /48); nunca e-mail, CPF, CNPJ, valores ou senha | segurança e auditoria (quem fez o quê e quando) | legítimo interesse | 6 meses, limpeza diária; apagar a conta apaga os da conta | Supabase (`registro_atividades`) |
| Atendimento | quem escreve | conteúdo do e-mail | responder e provar atendimento | exercício regular de direitos | até 5 anos do último contato | caixa do `CONTATO_EMAIL` |
| Pedidos atendidos | ninguém identificado | total por dia de contas apagadas e dados baixados | provar atendimento (art. 6º, X) | obrigação de responsabilização | sem prazo (não identifica) | Supabase (`lgpd_registro`) |

Transferência internacional (art. 33): os dados das contas ficam no Brasil (Supabase São Paulo, funções da Vercel em `gru1`, Asaas). Saem do país: avisos de erro (Sentry), entrega dos e-mails de login (provedor SMTP) e, se a pessoa escolher, o login Google. Base: garantias contratuais dos fornecedores (Resolução CD/ANPD nº 19/2024). **Suposição:** os termos de cada fornecedor cobrem isso; conferir no T40.

## 3. Direitos do titular (art. 18) e como atender

| Direito | Como a pessoa exerce | Como atender pelo contato |
|---|---|---|
| Confirmação e acesso | Minha conta → Privacidade e dados → Baixar meus dados | Pedir que escreva do e-mail da conta; rodar a consulta da seção 5 |
| Correção | Minha conta → Empresas; e-mail em Minha conta → Acesso e segurança | Se a pessoa não consegue: Supabase → Authentication → Users → trocar e-mail |
| Anonimização, bloqueio ou eliminação | Apagar cálculo ou conta (imediato) | Supabase → Authentication → Users → Delete user (cascata). Antes, cancelar a assinatura no Asaas |
| Portabilidade | Baixar meus dados (JSON) | Mesmo arquivo |
| Informação sobre compartilhamento | Política, seção "Com quem compartilhamos" | — |
| Revogação de consentimento | Lista de espera (T49): `/lista-espera/sair` com o e-mail + CAPTCHA (antes do aviso, sem conta) ou pelo link do aviso (com confirmação) | Pedido pelo contato: conferir que veio do mesmo e-mail e apagar com `delete from public.lista_espera where email = lower('pessoa@exemplo.com');` |
| Oposição e revisão | Pelo contato | Avaliar e responder |

Prazo de resposta: **até 15 dias** (art. 19, II). Registrar cada pedido atendido na caixa do contato.

## 4. Retenção (T42)

- Contas sem nenhum acesso há **24 meses** e sem assinatura viva ou com acesso válido: apagadas no dia 1º de cada mês (função `apagar_contas_inativas()` no `pg_cron`). Tudo da conta some junto. **Decisão do T42:** o prazo de 24 meses é proposta; mudar exige mudar o SQL, `MESES_INATIVIDADE` e a política.
- Lista de espera (T49/T54): pendente (sem confirmar o e-mail) 2 dias; confirmada 6 meses contados da confirmação (decisão do Mateus em 02/12/2026: 6 meses; **Suposição:** contar da confirmação, que é quando a inscrição passa a valer, diferença de no máximo 2 dias), função `lista_espera_limpar()` às 04h20 UTC; chaves de limite: 1 dia.
- Buscas sem resultado: 30 dias. Avisos do Asaas: 60 dias. Funil e `lgpd_registro`: só totais, sem prazo.
- **Limitação:** a conta é apagada sem aviso prévio por e-mail (o site ainda não tem envio de e-mail transacional). Futuro: avisar 30 dias antes.
- **Pendência (Decisão do T40):** o Marco Civil da Internet (Lei 12.965/2014, art. 15) obriga provedores de aplicação constituídos como **pessoa jurídica** com fins econômicos a guardar registros de acesso (IP, data e hora) por 6 meses. Hoje o site não guarda isso além do que a Vercel e o Supabase mantêm. Se o produto for operado por uma empresa, avaliar com advogado e, se preciso, ligar a retenção de logs (Vercel Log Drains ou similar) com acesso restrito.

## 5. Consultas úteis (SQL Editor, só o Mateus)

Registro de atividades (quem fez o quê e quando): consultas prontas em [`auditoria.md`](auditoria.md).

```sql
-- pedidos atendidos por mês
select date_trunc('month', dia)::date as mes, tipo, sum(total) from public.lgpd_registro group by 1, 2 order by 1 desc;
-- dados de uma conta (pedido pelo contato). Troque o e-mail.
select u.id, u.email, u.created_at, u.last_sign_in_at,
       (select json_agg(a) from public.aceites_termos a where a.usuario_id = u.id) as aceites,
       (select row_to_json(e) from public.empresas e where e.usuario_id = u.id) as empresa,
       (select row_to_json(s) from public.assinaturas s where s.usuario_id = u.id) as assinatura,
       (select count(*) from public.calculos c where c.usuario_id = u.id) as calculos
from auth.users u where u.email = 'pessoa@exemplo.com';
```

## 6. Plano de resposta a incidente (art. 48)

Incidente = alguém de fora acessou, vazou, alterou ou apagou dados pessoais (ex.: chave secreta vazada, falha de RLS, conta do Supabase invadida).

1. **Conter (na hora):** trocar a chave vazada (Supabase → API Keys; Asaas → Integrações; Vercel → Environment Variables) e fazer redeploy; se for falha de código, reverter o deploy na Vercel.
2. **Entender (até 24 h):** o que vazou, de quantas contas, desde quando. Guardar prints e logs.
3. **Avaliar o risco:** dado de pagamento, CNPJ/CPF ou histórico de muitas contas = risco relevante.
4. **Comunicar (até 3 dias úteis do conhecimento, Resolução CD/ANPD nº 15/2024):** formulário de comunicação de incidente no site da ANPD e e-mail às pessoas afetadas, em linguagem simples: o que aconteceu, quais dados, o que fizemos e o que elas devem fazer.
5. **Registrar:** data, causa, dados, contas, comunicações e correção, num arquivo `docs/incidentes/AAAA-MM-DD.md` (sem dados pessoais). A ANPD pede guardar esse registro por 5 anos.

## 7. Regra para quem mexe no projeto (privacidade desde a concepção)

Antes de abrir um PR que trate dado pessoal:

- **Precisa mesmo?** Se dá para fazer sem o dado, ou com ele só no navegador, faça assim (como o XML).
- **Novo dado ou serviço?** Atualize `site/src/lib/privacidade.ts`, a seção 2 deste arquivo e suba `VERSAO_TERMOS` (quem tem conta aceita de novo).
- **Tabela nova com dado de conta:** `usuario_id ... on delete cascade`, RLS ligada, só as permissões necessárias e entrar no "Baixar meus dados" (`site/src/lib/lgpd-navegador.ts`).
- **Prazo:** todo dado guardado tem prazo ou some com a conta. Registros temporários têm limpeza no `pg_cron`.
- **Logs e erros:** nunca mandar e-mail, CPF/CNPJ, token ou conteúdo de nota para `console`, Sentry ou serviço externo.
- **Arquivos gerados (relatórios, planilhas):** gerar no navegador ou entregar só para a própria conta; nada de link público permanente.
- **Segurança mínima:** seguir `docs/seguranca.md` (chaves só no servidor, RLS, limites de tamanho e de pedidos).

## 8. O que o Mateus precisa decidir ou fazer

Também em `PARA-FAZER-MATEUS.txt`:

1. Rodar o SQL `supabase/migrations/20261128120000_lgpd.sql` no SQL Editor (depois do `20261127210000_revisao_seguranca.sql`).
2. **Decisão do T40:** quem é o controlador (nome ou empresa e CNPJ) → `CONTROLADOR_NOME` na Vercel.
3. Criar o `CONTATO_EMAIL` (e-mail do produto) na Vercel: é também o canal de privacidade.
4. **Decisão do T42:** confirmar 24 meses para apagar contas inativas.
5. Revisão de advogado da política e dos termos (T21), incluindo o ponto do Marco Civil (seção 4).

## Área da conta (T45, 01/12/2026)

- Nenhum dado novo é guardado. A lista de cobranças vem do Asaas na hora (`GET /api/assinatura`, com login e limite de pedidos) e não é gravada no site nem em log.
- Troca de e-mail: o Supabase guarda o e-mail novo enquanto espera as duas confirmações (tratamento "Conta").
- "Guardado só neste navegador" lista e limpa as chaves de `CHAVES_NAVEGADOR` (`privacidade.ts`); chave nova no navegador entra lá.
- `VERSAO_TERMOS` subiu para `2026-12-02` (textos de "Conta", "Assinatura" e dos direitos mudaram).

## Registro de atividades (T48, 01/12/2026)

- Tabela nova `registro_atividades`, gravada por gatilhos do banco e pelo servidor; a pessoa só lê as próprias linhas (Minha conta → Acesso e segurança) e elas entram no "Baixar meus dados".
- Minimização: IP mascarado no próprio banco (`mascarar_ip`), navegador reduzido a "Chrome / Android" (`resumir_navegador`), campos alterados da empresa só pelo nome. Detalhe limitado a 2 KB.
- Prazo de 6 meses (igual ao art. 15 do Marco Civil para registros de acesso). **Decisão do T40 (advogado):** o art. 15 pede o IP completo; guardamos mascarado por minimização. Se o advogado disser que precisa do IP completo, muda só a função `mascarar_ip`.
- `VERSAO_TERMOS` subiu para `2026-12-03` (quem tem conta aceita de novo).

## Lista de espera (T49, 02/12/2026)

Quem não tem conta pode deixar o e-mail para receber **um único aviso** quando a assinatura abrir. Ticket: [`tickets/T49-lista-de-espera-sem-conta.md`](tickets/T49-lista-de-espera-sem-conta.md). SQL: `supabase/migrations/20261202120000_lista_espera.sql` (teste local: `supabase/testes/lista_espera_teste.sql` e `lista_espera_concorrencia.sh`).

- **Base legal: consentimento** (art. 7º, I). A caixa nunca vem marcada; o texto aceito tem versão (`VERSAO_ACEITE_LISTA` em `site/src/lib/lista-espera.ts`, igual à constante do formulário `ListaEspera.tsx`; um teste confere). Mudou o texto? Suba a versão.
- **Minimização:** só o e-mail normalizado (minúsculo, sem espaços), data, versão do aceite e origem (`site`, `planos`, `resultado`). Sem nome, sem IP. O limite anti-abuso usa `HMAC(LISTA_ESPERA_SEGREDO, dia + IP)` (IPv6 reduzido ao /64): o banco vê um código que muda todo dia e é apagado em 1 dia.
- **Retirar o consentimento sem conta, a qualquer momento** (art. 8º, § 5º): (1) antes do aviso, em `/lista-espera/sair`, digitando o e-mail + CAPTCHA (resposta neutra: não diz se o e-mail estava na lista); (2) pelo link do aviso, `/lista-espera/sair#t=<id>.<HMAC(id)>`; (3) pelo contato, escrevendo do mesmo e-mail. Em todos, a linha é apagada na hora. A confirmação de sucesso da inscrição já mostra "Mudou de ideia? Sair da lista".
- **Posse do endereço: comprovada desde o T54** (confirmação dupla, ver a seção "Confirmação por e-mail (T54)" abaixo). Riscos que sobram e mitigação:
  - *Terceiro inscreve o e-mail de outra pessoa:* ela recebe só o e-mail de confirmação (no máximo 1 a cada 15 minutos), que diz "não foi você? ignore" e traz o link de saída. Sem o clique, o dado some em 2 dias e ela nunca recebe o aviso. CAPTCHA, 5/hora por IP, teto global de 300/hora e teto de 60 e-mails de confirmação por dia limitam o abuso.
  - *Terceiro tira o e-mail de outra pessoa* pelo formulário de saída: ela perde o aviso e pode se inscrever de novo. Mesmo CAPTCHA, 5/hora por IP e teto global de 100/hora. Aceito em troca de uma retirada fácil, sem conta e sem e-mail.
  - *Descobrir quem está na lista:* bloqueado. Inscrição e saída respondem igual, esteja o e-mail na lista ou não.
  - Confirmação dupla: **decidida pelo Mateus em 05/12/2026** e feita no T54.
- **IP confiável:** na Vercel, `x-forwarded-for`/`x-real-ip` são escritos pela própria Vercel, que descarta o valor mandado pelo visitante ([documentação](https://vercel.com/docs/headers/request-headers)). Fora da Vercel (`VERCEL` ausente) esses cabeçalhos são do visitante; aí todos os pedidos contam como uma única chave `local`. Testado: trocar `x-real-ip` a cada pedido não fura o limite.
- **Limite distribuído e concorrência:** contadores na tabela `lista_espera_limite` com `insert ... on conflict do update` (a linha trava; atômico entre instâncias). 20 inscrições simultâneas do mesmo e-mail = 1 linha. O limite em memória (10/min por instância) é só a primeira barreira, e o Firewall da Vercel (100/min em `/api/*`) continua valendo.
- **Rotação do segredo:** `LISTA_ESPERA_SEGREDO` assina; `LISTA_ESPERA_SEGREDO_ANTERIOR` (opcional) só confere links. Para trocar: (1) copie o valor atual para `LISTA_ESPERA_SEGREDO_ANTERIOR`; (2) ponha um novo em `LISTA_ESPERA_SEGREDO`; (3) redeploy; (4) apague o anterior 6 meses depois (nenhuma inscrição vive mais que isso). Os contadores de limite apenas zeram. Vazou o segredo? Faça a troca **sem** manter o anterior: links antigos deixam de valer, e a saída continua pelo formulário e pelo contato.
- **Elegibilidade do aviso:** o envio usa **só** `lista_espera_para_aviso()` (confirmadas, vigentes, `apagar_em` no futuro, sem aviso) e marca com `lista_espera_marcar_avisado(ids)`, que ignora vencidas e já avisadas. Inscrição vencida nunca é elegível, mesmo antes da limpeza diária. Se a pessoa se inscreve de novo com uma inscrição vencida ainda não apagada, ela é renovada como nova (novo aceite, novo prazo).
- **Segurança e privilégio mínimo:** a rota confere o Turnstile no Siteverify (sucesso + hostname do site em produção) antes de gravar. Tabelas com RLS sem policy e sem permissão para `anon`/`authenticated` (inclusive contra os *default privileges* do Supabase, revogados no fim da migração). Funções de uso `security definer` com `search_path` vazio, só para `service_role`; os contadores internos não têm permissão para ninguém.
- **Logs e analytics:** nada de e-mail, token, segredo ou corpo em `console.*` (um teste confere os arquivos da lista); o registro de atividades recebe só motivo e rota (IP mascarado, regra do T48). O token de saída fica no fragmento `#`, que não chega ao servidor, aos logs da Vercel, ao Vercel Analytics nem ao Referer; a página o apaga da barra de endereço ao abrir. Sentry já remove corpo, cabeçalhos e query string.
- **Sem configuração = indisponível:** faltando `TURNSTILE_SECRET_KEY`, `LISTA_ESPERA_SEGREDO` (32+ caracteres), `RESEND_API_KEY` (T54) ou a chave secreta do Supabase, as rotas respondem 503 e o formulário diz que está indisponível. A calculadora não é afetada.
- **Consulta e correção** para quem nunca criou conta: pelo contato, escrevendo do mesmo e-mail. Consultar: `select email, inscrito_em, confirmado_em, apagar_em, aceite_versao, avisado_em from public.lista_espera where email = lower('pessoa@exemplo.com');`. Corrigir = sair e se inscrever de novo com o e-mail certo.
- **Envio do aviso** (depois, operação do Mateus, fora do T49): só pela função de elegíveis, um e-mail por pessoa, com o link `linkDesinscricao()` de cada uma, e marcar o aviso. Não usar a lista para outra coisa.
- **Contagem de adesão:** entra com o contrato de eventos do T53 (só total por dia, sem e-mail). Até lá, `select count(*) from public.lista_espera_para_aviso();` no SQL Editor.
- `VERSAO_TERMOS` subiu para `2026-12-04` (a política ganhou o tratamento "Lista de espera" e o direito de retirar o consentimento).

### Confirmação por e-mail (T54, 05/12/2026)

Decisão do Mateus: a inscrição só vale depois de a pessoa clicar no link de um e-mail (confirmação dupla, *double opt-in*). Ticket: [`tickets/T54-lista-de-espera-confirmacao-email.md`](tickets/T54-lista-de-espera-confirmacao-email.md). SQL: `supabase/migrations/20261205120000_lista_espera_confirmacao.sql` (teste local: `supabase/testes/lista_espera_confirmacao_teste.sql` e `lista_espera_confirmacao_concorrencia.sh`).

- **Fluxo:** formulário → `POST /api/lista-espera` grava a inscrição **pendente** (`confirmado_em` nulo, `apagar_em` = agora + 2 dias) e responde na hora a mesma mensagem para todo mundo → depois da resposta (`after()` do Next), o servidor manda o e-mail pelo Resend → a pessoa abre `/lista-espera/confirmar#t=...` e clica em "Confirmar meu e-mail" → `POST /api/lista-espera/confirmar` → `lista_espera_confirmar(id)` grava `confirmado_em` e `apagar_em` = agora + 6 meses.
- **Token de confirmação:** `<id>.<validade Unix>.<HMAC-SHA256(LISTA_ESPERA_SEGREDO, "lista-espera:confirmar:<id>:<validade>")>`. Vale **48 horas** (`VALIDADE_CONFIRMACAO_HORAS`); a validade faz parte da assinatura, então não dá para esticar. Propósito separado do token de saída: um não serve no lugar do outro (teste confere). Conferência em tempo constante; aceita `LISTA_ESPERA_SEGREDO_ANTERIOR` durante uma troca. O token não fica no banco: sair da lista apaga a linha e o link morre junto.
- **Antivírus e pré-visualização não confirmam:** o token vai no fragmento `#` (não chega ao servidor, a logs, ao Analytics nem ao Referer), a página o tira da barra de endereço e só faz o POST no clique.
- **Não revela quem está na lista:** nova, pendente e já confirmada recebem a mesma resposta, no mesmo tempo (o e-mail sai depois da resposta). Confirmada não recebe e-mail novo.
- **Limites de envio:** no máximo 1 e-mail de confirmação a cada 15 minutos por endereço; teto global de **60 e-mails de confirmação por dia** (`p_maximo_envios_dia`), para sobrar folga para o login nos 100/dia do Resend grátis. Passou do teto: resposta 503 com mensagem própria e nada é gravado. E-mail que o Resend recusou: `lista_espera_envio_falhou(id)` libera reenvio na hora.
- **Operador novo:** Resend (envio). Recebe o endereço, o assunto e o texto do e-mail; os links levam o token no fragmento. Mesmo serviço que já manda os e-mails de login (SMTP do Supabase). Chave só de envio, `RESEND_API_KEY`, só na Vercel.
- **Logs:** a rota só escreve "e-mail de confirmação não saiu" ou o status do Resend, nunca o endereço ou o link (teste confere os arquivos).
- `VERSAO_ACEITE_LISTA` subiu para `2026-12-05` (o texto da caixa agora avisa que chega um e-mail de confirmação) e `VERSAO_TERMOS` para `2026-12-05` (política: confirmação, prazos novos e o Resend).

## Nota de serviço na importação (T25, 06/12/2026)

Ticket: [`tickets/T25-importar-nfs-e-nacional.md`](tickets/T25-importar-nfs-e-nacional.md).

- **O que muda:** a importação passa a ler a NFS-e do padrão nacional (XML do Emissor Nacional). Continua tudo no navegador: o arquivo não sai do computador.
- **Minimização:** da NFS-e só saem para o cálculo e o histórico o código NBS, o valor, a classificação, a data de competência, a cidade e o CNPJ/CPF do prestador (a própria empresa). Do tomador (cliente) nada é lido. A descrição livre do serviço (`xDescServ`) é **ignorada**, porque costuma ter nome do cliente, número de contrato ou processo; no lugar dela vai a descrição oficial do código (`xNBS` ou `xTribNac`), que é texto de tabela pública.
- **Logs:** nada novo é registrado. A chave da NFS-e tem o CNPJ/CPF do prestador, por isso segue a mesma regra da chave da NF-e (não vai para log).
- `VERSAO_TERMOS` subiu para `2026-12-06` (o tratamento "Histórico de cálculos" e "Classificações confirmadas" passaram a citar serviços).

## Foto da nota para preencher a simulação (T60, 06/12/2026)

Ticket: [`tickets/T60-preencher-simulacao-pela-foto-da-nota.md`](tickets/T60-preencher-simulacao-pela-foto-da-nota.md).

- **A imagem nunca sai do aparelho.** A leitura (OCR) roda no navegador, em WebAssembly, com o Tesseract (código aberto, Apache-2.0). Os arquivos do OCR são servidos pelo próprio site (`/ocr/`), sem CDN de terceiros: nem a imagem nem o IP da pessoa vão para outro serviço por causa da foto. Código de barras e QR code: API `BarcodeDetector` do próprio navegador, quando existe; senão o `zxing-wasm` (MIT), também em WebAssembly no aparelho, com o arquivo servido pelo próprio site (`/ocr/zxing_reader.wasm`).
- **O que vai para o servidor:** só os códigos NCM achados (`GET /api/codigos?codigos=...`), para conferir se existem na tabela oficial. NCM é código de produto, não identifica ninguém. Valor, chave de acesso, CNPJ e o texto lido não são enviados.
- **Nada é guardado:** sem banco, sem `localStorage`, sem log, sem Sentry, sem Analytics/funil. O modelo do português do Tesseract (arquivo público) fica em cache no navegador (IndexedDB) para a próxima leitura ser rápida; não tem dado da pessoa.
- **Minimização na tela:** da chave de acesso a tela mostra número, série, mês, estado e o CNPJ/CPF de quem emitiu (o que já está impresso na nota que a pessoa tem na mão). Dados do destinatário não são extraídos. O "texto lido" fica num quadro recolhido, só na tela.
- **Finalidade e transparência:** só preencher campos. A pessoa marca "Conferi" antes de usar e o cálculo continua no botão de sempre (regra 3 do AGENTS.md: nunca inventar número).
- `VERSAO_TERMOS` subiu para `2026-12-06` (a política ganhou o tratamento "Foto da nota para preencher a simulação").

### Várias empresas por conta (T62, 06/12/2026)

Ticket: [`tickets/T62-varias-empresas-por-conta.md`](tickets/T62-varias-empresas-por-conta.md). SQL: `supabase/migrations/20261206150000_varias_empresas.sql` (teste local: `supabase/testes/varias_empresas_teste.sql` e `varias_empresas_concorrencia.sh`).

- **Dado novo:** só o apelido da empresa (texto curto que a própria pessoa escolhe). As empresas de um contador são dados de terceiros (os clientes dele): o contador é o controlador desses dados e nós somos operador; por isso CNPJ e razão social continuam **opcionais** e nada de dado da empresa vai para registros ou logs.
- **Isolamento:** RLS por conta como antes, mais a chave estrangeira composta `(empresa_id, usuario_id)` no histórico: o banco recusa guardar ou mover um cálculo para empresa de outra conta, mesmo que o id vaze. Teste local com duas contas e teste de mutação.
- **Apagar:** apagar a empresa apaga os cálculos dela (`on delete cascade`), com aviso e contagem antes; apagar a conta apaga todas as empresas.
- **Navegador:** chave `calcula-reforma:empresa-ativa` (conta, id e apelido da empresa em uso). Entra no "Baixar meus dados" e sai ao apagar a conta.
- **Baixar meus dados:** passa a levar `empresas` (lista com todas), no lugar de `empresa`.
- **Registro de atividades:** eventos de empresa levam só o id da empresa; `calculo_movido` registra de qual para qual empresa (ids). Nunca CNPJ, nome ou apelido.
- `VERSAO_TERMOS` subiu para `2026-12-06` (o tratamento "Dados das empresas" mudou).

### Assistentes de IA conectados à conta (T67, 10/12/2026)

- **Fluxo novo**: com o conector com login (`/api/mcp/conta`), um assistente de IA autorizado pela pessoa (consentimento em `/oauth/consent`) lê empresas e histórico da conta e calcula XML mandado na conversa. Base legal: **consentimento** (pode desconectar a qualquer momento). Item `assistentes-ia` em `site/src/lib/privacidade.ts`; `VERSAO_TERMOS` subiu para `2026-12-10` e os termos ganharam a seção "Assistentes de IA".
- **Minimização**: o assistente só vê as ferramentas e empresas que a pessoa liberou (padrão: leitura ligada, guardar desligado). Perfil, assinatura, aceites e atividades ficam fechados para o token de assistente (SQL `20261210180000_assistentes_ia.sql`).
- **XML na conversa**: passa pelo servidor só na memória para ler e calcular; não vai para log nem banco. Só vira histórico com "pode guardar" ligado e pedido explícito, com os mesmos campos da importação do site (sem dados do cliente final). Isso muda a frase antiga "o XML nunca sai do seu computador", que agora vale para a importação pelo site.
- **Transferência internacional**: as respostas vão para a empresa do assistente que a pessoa escolheu (Anthropic, OpenAI...), a pedido e com consentimento dela (art. 33, VIII). Está na política e na tela de consentimento.
- **Registro e exclusão**: autorizações ficam no Supabase Auth (somem com a conta; `revokeGrant` desconecta); permissões no `app_metadata`; cada uso em `registro_atividades` (`assistente_ia`, 6 meses). "Baixar meus dados" inclui `assistentes_de_ia` (permissões e assistentes conectados).

### Chaves de API e uso (T68, 10/12/2026)

- Item `chaves-api` em `privacidade.ts`; `VERSAO_TERMOS` = `2026-12-10.2`; termos com a seção "API e chaves".
- Guardado: nome da chave, prefixo visível, sha-256 (a chave inteira não é recuperável), datas; uso por dia e rota (pedidos e erros). Nada do conteúdo dos pedidos nem IP. Base: contrato. Uso apagado após 13 meses (`limpar_uso_api`, diária); chaves somem com a conta (`on delete cascade`).
- RLS: a pessoa só lê as próprias linhas; escrita só pelo servidor; token de assistente de IA não lê. "Baixar meus dados" inclui `chaves_de_api` (sem o resumo).

### Pedidos de aprovação do assistente e conciliação (T69, 10/12/2026)

- Item `aprovacoes-assistente` em `privacidade.ts`; `VERSAO_TERMOS` = `2026-12-10.3`; termos ("Assistentes de IA") explicam que guardar ou apagar pedido pelo assistente só acontece com "Aprovar".
- Guardado em `aprovacoes_assistente`: ação, resumo curto (título, empresa e totais), empresa, situação, datas e id do aplicativo do assistente. Enquanto espera, também o cálculo pronto (mesmos campos da importação, sem cliente final) ou o id do cálculo a apagar; esse conteúdo é **apagado ao decidir ou ao vencer (7 dias)**. Tudo sai em 90 dias (`limpar_aprovacoes_assistente`, diária). Base: contrato. `on delete cascade` na conta e na empresa.
- RLS: a pessoa (e o assistente dela) leem os próprios pedidos; só o servidor grava. "Baixar meus dados" inclui `pedidos_de_aprovacao_do_assistente` (sem os dados da ação).
- Conciliação: guarda no histórico, junto do item, a CBS e o IBS que a própria nota destacou (`destacado`). É dado fiscal da empresa, já presente no XML que a pessoa importou; nenhum dado de cliente final.

### Speed Insights, funil e buscas pelo servidor (T73, 14/12/2026)

- **Speed Insights** (Vercel): mede o tempo de carregamento (LCP, INP, CLS) de cada página, sem cookie e sem identificar ninguém; o endereço vai sem `?` e `#` (mesmo corte do Web Analytics). Entrou no item `visitas` de `privacidade.ts`; `VERSAO_TERMOS` = `2026-12-14`. Só envia depois que o Mateus liga "Speed Insights" no painel da Vercel.
- **Funil**: o navegador manda a etapa para `/api/funil`, que usa o IP só para o limite (memória, 1 minuto) e soma no banco com a chave secreta. Nada novo é guardado.
- **Buscas sem resultado**: mesmos campos e prazo (30 dias); muda só quem grava (o servidor, com a chave secreta) e o momento (depois de 2 s sem digitar).

