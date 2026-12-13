# API pública e servidores MCP (T65 e T67)

O Calcula Reforma pode ser usado por **pessoas** (o site), por **sistemas** (a API) e por **agentes de IA** (o servidor MCP), todos com a mesma conta: o porte da calculadora oficial da Receita (`site/src/motor/`), chamado só por `site/src/lib/motor.ts`.

> A IA só interpreta. Quem faz a matemática é o motor determinístico, conferido contra a calculadora oficial em 1.519 pedidos. Toda resposta diz a versão da calculadora, a alíquota usada e a fonte.

## O que é cada coisa

| Coisa | Para quê | Endereço |
|---|---|---|
| **API** | Outros sistemas (planilhas, ERPs, sites) pedem uma conta e recebem JSON | `https://calculareforma.mkautobots.site/api/v1/...` |
| **OpenAPI** | Arquivo padrão que descreve a API: qualquer programador ou ferramenta lê e sabe usar | `https://calculareforma.mkautobots.site/api/v1/openapi.json` |
| **MCP** | Protocolo aberto para agentes de IA (Claude, ChatGPT e outros) descobrirem e usarem as ferramentas sozinhos | `https://calculareforma.mkautobots.site/api/mcp` |

Tudo é **grátis, sem cadastro e só de leitura**. Nenhuma ferramenta pede ou guarda dado pessoal.

## As 5 ferramentas

O catálogo fica num lugar só, `site/src/lib/agentes-ferramentas.ts`. O MCP e o OpenAPI leem dele; as funções estão em `site/src/lib/agentes.ts`.

| Ferramenta MCP | Rota da API | O que faz |
|---|---|---|
| `simular_tributos` | `POST /api/v1/simular` | CBS e IBS de uma venda. Entrada: `valor`, `uf`, `cidade` (ou `municipio` IBGE), `atividade` em palavras (ou `codigo` NCM/NBS + `cClassTrib`), `data` opcional; `seletivo` (`revenda` ou `fabricacao`) só para produto com Imposto Seletivo: sem ele a resposta é `IMPOSTO_SELETIVO_ESCOLHER` |
| `comparar_cenarios` | `POST /api/v1/comparar` | 2 a 5 simulações e a diferença de cada uma para a primeira, em centavos |
| `consultar_aliquotas` | `GET /api/v1/aliquotas?data=` | Alíquotas cheias vigentes, status (provisória/oficial), explicação e fontes (`site/src/dados/aliquotas.json`) |
| `buscar_classificacao_fiscal` | `GET /api/v1/classificacao?consulta=` | NCM, NBS e cClassTrib nas tabelas oficiais + o dicionário de atividades do site |
| `consultar_legislacao` | `GET /api/v1/legislacao?cClassTrib=` ou `?consulta=` | O que as tabelas oficiais dizem de uma classificação: artigo da LC 214/2025, redução da CBS e do IBS, CST, modelo da memória de cálculo; busca também no glossário e nos artigos do site |

### O que toda resposta traz (transparência)

- `transparencia.calculadoraOficial`: versão (ex.: 1.7.3), commit, repositório e versão das tabelas da Receita;
- `transparencia.tabelaAliquotas`: versão da nossa tabela, período, status, aviso de provisória e fontes;
- `transparencia.dataReferencia`, `versaoApi`, aviso de que o site não é do governo e a licença MIT;
- em `simular_tributos`: `entradaUsada` (o que de fato foi para a calculadora), `premissas` (o que nós assumimos, por exemplo "pizzaria foi entendido como Restaurante, cClassTrib 200047" ou "sem cClassTrib usamos 000001"), a resposta do motor com a memória de cálculo oficial, `resumo` em centavos e `limitacoes` (sem créditos, sem Simples Nacional, uma venda por vez).

Item que a calculadora não calculou volta com `resultado.ok: false`, `resumo.calculado: false` e o motivo. **Nunca há número estimado.**

### Exemplo (API)

```bash
curl -X POST https://calculareforma.mkautobots.site/api/v1/simular \
  -H 'content-type: application/json' \
  -d '{"valor":1000,"uf":"SP","cidade":"São Paulo","atividade":"pizzaria","data":"2027-01-15"}'
```

Resposta (resumo): CBS R$ 62,40, IBS R$ 0,60, total R$ 63,00 (6,3% da venda), redução de 40% (art. 275 da LC 214/2025), calculadora 1.7.3, CBS 10,4% (Resolução do Senado nº 61/2026).

## Como conectar num agente de IA

O endereço é sempre o mesmo: **`https://calculareforma.mkautobots.site/api/mcp`**. Não tem senha nem chave.

### Claude (claude.ai e app do Claude)

Funciona no plano grátis (1 conector personalizado) e nos pagos.

1. Abra o Claude > **Customize** (Personalizar) > **Connectors** (Conectores).
2. Clique em **+ Add** > **Add custom connector**.
3. Cole `https://calculareforma.mkautobots.site/api/mcp` e clique em **Continue**.
4. Confira o nome ("Calcula Reforma"). Em **Sign-in method**, deixe **No sign-in**. Clique em **Add**.
5. Numa conversa nova: botão **+** (embaixo, à esquerda) > **Connectors** > ligue **Calcula Reforma**.
6. Teste: *"Tenho uma pizzaria em São Paulo. Quanto seria a CBS e o IBS de uma venda de R$ 1.000 em janeiro de 2027?"*

Fonte: [Claude: custom connectors usando MCP remoto](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

### ChatGPT (chatgpt.com, no computador)

Depende do plano: Pro conecta servidores MCP de leitura; Business, Enterprise e Edu pedem um administrador. No celular não dá.

1. Abra o ChatGPT no navegador > **Plugins** (em alguns planos aparece como **Apps/Conectores**; se não aparecer, ative o **Developer mode** em Configurações).
2. Clique no **+** > adicionar servidor MCP personalizado.
3. Nome: `Calcula Reforma`. Em **Connection**, cole `https://calculareforma.mkautobots.site/api/mcp`.
4. Autenticação: **sem autenticação** (No authentication).
5. Marque o aviso de risco > **Create** > confira as 5 ferramentas > instale.
6. Numa conversa nova, digite **@**, escolha **Calcula Reforma** e faça a pergunta.

Fontes: [OpenAI: conectar servidores MCP no ChatGPT](https://help.openai.com/articles/12584461) e [Developer mode](https://developers.openai.com/api/docs/guides/developer-mode). As telas do ChatGPT mudam com frequência; se um nome de menu não bater, o caminho é sempre "adicionar servidor MCP personalizado por URL".

### Outros agentes e testes técnicos

- **Claude Code**: `claude mcp add --transport http calcula-reforma https://calculareforma.mkautobots.site/api/mcp`
- **MCP Inspector** (ferramenta oficial de teste): `npx @modelcontextprotocol/inspector`, transporte "Streamable HTTP", URL acima.

## Como o servidor MCP funciona (técnico)

- Arquivos: `site/src/app/api/mcp/route.ts` (rota) e `site/src/lib/agentes-mcp.ts` (protocolo). Sem dependência nova: o protocolo é JSON-RPC simples e foi escrito à mão para ser auditável.
- **Transporte Streamable HTTP sem estado**: cada pedido é um POST com uma mensagem JSON-RPC; a resposta volta inteira em `application/json`. Sem sessão (`Mcp-Session-Id`), sem stream, sem GET (405) e sem DELETE (405). Roda como função da Vercel, igual às outras rotas.
- **Duas gerações do protocolo no mesmo endereço** ("dual-era", permitido pela especificação):
  - moderna `2026-07-28`: sem aperto de mão; cada pedido traz a versão em `params._meta` e nos cabeçalhos `MCP-Protocol-Version`, `Mcp-Method` e `Mcp-Name`, que conferimos contra o corpo (erro `-32020` se não batem, `-32022` se a versão não é suportada). Atende `server/discover`, `tools/list` (com `ttlMs` e `cacheScope`) e `tools/call`;
  - legada `2025-03-26`, `2025-06-18` e `2025-11-25`: começa com `initialize`; como não há estado, cada pedido seguinte é atendido do mesmo jeito. É o que a maioria dos clientes usa hoje (conferido com o cliente oficial `@modelcontextprotocol/sdk` 1.32.2).
- Ferramentas marcadas `readOnlyHint: true` e `destructiveHint: false`. Erro de entrada da ferramenta volta como `isError: true` com o motivo (o agente pode corrigir e tentar de novo); erro de protocolo volta como erro JSON-RPC.
- Especificação: [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28), [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), [versões e compatibilidade](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning).

## Segurança, abuso e custo

| Proteção | Valor | Onde |
|---|---|---|
| Limite por IP, MCP | 90 mensagens/min | `LIMITE_POR_MINUTO` em `agentes-mcp.ts` |
| Limite por IP, API | simular 60/min, comparar 20/min, consultas 120/min | `LIMITES_API` em `agentes-http.ts` |
| Tamanho do pedido | MCP 32 KB; simular 4 KB; comparar 16 KB; textos cortados em 80 a 200 caracteres | mesmos arquivos |
| Cenários por comparação | no máximo 5 | `MAX_CENARIOS` em `agentes.ts` |
| Origem (navegador) | aceita HTTPS e `localhost`; recusa o resto (403) | `origemAceita` |
| Cache | consultas GET em cache da Vercel por 1 hora; OpenAPI gerado no build | `agentes-http.ts`, rota do OpenAPI |

- O limite por IP fica na memória de cada instância da Vercel (mesma técnica das outras rotas, `site/src/lib/limite.ts`). Não é barreira global; se um dia aparecer abuso, a regra de rate limit do Firewall da Vercel cobre o site inteiro ([`seguranca.md`](seguranca.md)). **Não precisa configurar nada agora.**
- **Custo**: R$ 0. Não há chamada a IA paga: quem pensa é o agente do próprio usuário; o site só executa a conta, que leva milissegundos. Cada pedido conta como uma execução de função no plano da Vercel, como uma simulação feita pelo site.
- **LGPD (conector público)**: nenhuma ferramenta pede nome, CPF, CNPJ, e-mail ou nota. Nada é gravado em banco nem em log (não registramos as consultas). O IP só serve para o limite de pedidos e some da memória em 1 minuto, igual às rotas que já existiam. Por isso `privacidade.ts` e `VERSAO_TERMOS` não mudaram. Se uma ferramenta futura receber dado da empresa, ela entra no inventário e na regra 9 do `AGENTS.md`.

## Conector com login (T67, etapa 3)

Segundo endereço, para quem tem conta: **`https://calculareforma.mkautobots.site/api/mcp/conta`**. Faz tudo o que o público faz e, com a autorização da pessoa, lê a conta dela.

### As 10 ferramentas privadas

| Ferramenta | O que faz | Escreve? |
|---|---|---|
| `listar_empresas` | empresas liberadas da conta (nome, CNPJ, UF, município, regime) | não |
| `consultar_notas_fiscais` | notas guardadas no histórico, item a item, filtros por empresa, período, número, chave e produto; paginado (até 25) | não |
| `apurar_periodo` | soma CBS/IBS por mês (débito das vendas) e o que mais pesou; mesmas funções do painel (`painel.ts`) | não |
| `identificar_divergencias` | item não calculado, classificação não confirmada, 000001 com especial disponível, alíquota antiga, notas fora, numeração com falta, cálculos sem detalhe | não |
| `gerar_relatorio` | planilha CSV do mês (`planilhaDoMes`) + link do painel para o PDF | não |
| `importar_xml` | lê e calcula até 20 XMLs (2,5 MB) mandados na conversa, mesmo caminho da importação do site; `guardar: true` grava no histórico **só** se a pessoa ligou "pode guardar" | só com permissão |
| `conciliar_notas` (T69) | CBS/IBS destacado na nota × calculado pelo porte, item a item; notas guardadas ou XMLs da conversa | não |
| `acompanhar_pendencias` (T69) | lista única por empresa e prioridade: pedidos esperando, diferenças de destaque, mês fechado sem nota e as divergências | não |
| `pedir_aprovacao` (T69) | cria um pedido (`guardar_importacao` ou `apagar_calculo`) que a pessoa aprova em Minha conta → Pendências e aprovações | só o pedido; a ação depende da pessoa |
| `ver_aprovacoes` (T69) | situação dos pedidos (pendente, aprovada, recusada, vencida, falhou) | não |

Código: `site/src/lib/agentes-conta.ts` (funções puras, testadas em `agentes-conta.test.ts`), catálogo em `agentes-conta-ferramentas.ts`, leitura do banco em `agentes-conta-servidor.ts`, rota em `src/app/api/mcp/conta/route.ts`. O servidor MCP é o mesmo do público (`tratarMcp` com uma `ConfigMcp` própria).

### Como o login funciona

OAuth 2.1, como pede a [autorização do MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization), com o **servidor OAuth 2.1 do próprio Supabase** do site (grátis, beta):

1. O assistente chama `/api/mcp/conta` sem token → `401` com `WWW-Authenticate: Bearer resource_metadata=".../.well-known/oauth-protected-resource/api/mcp/conta"`.
2. Os metadados (RFC 9728, rota em `src/app/.well-known/oauth-protected-resource/`) apontam o Supabase (`https://<projeto>.supabase.co/auth/v1`) como servidor de autorização.
3. O assistente se registra sozinho no Supabase (registro dinâmico) e abre o login; o Supabase manda a pessoa para **`/oauth/consent`** no site (`AutorizarAssistente.tsx`): ela entra e clica em Autorizar ou Recusar.
4. O Supabase entrega ao assistente um token da conta (1 h, renovável) com o campo `client_id`.
5. A cada pedido, `agentes-oauth.ts` confere o token com o Supabase (`auth.getUser`) e **exige `client_id`** (sessão comum do site é recusada com 403).

### Segurança e isolamento

| Proteção | Onde |
|---|---|
| Leitura com o token da pessoa (RLS: só as linhas dela) | `fonteDaConta` em `agentes-conta-servidor.ts` |
| Token de assistente não grava, não altera e não apaga nada no banco; não lê perfil, assinatura, aceites nem atividades; não apaga a conta nem aceita termos | SQL `20261210180000_assistentes_ia.sql` (regras restritivas com `e_assistente_de_ia()`) |
| Permissão por ferramenta, por empresa e "pode guardar" (padrão: leitura ligada, guardar desligado) | `agentes-permissoes.ts`, guardadas no `app_metadata` (só a chave secreta escreve) pela rota `PUT /api/conta/assistentes`, que recusa token de assistente |
| Guardar no histórico: servidor grava com `usuario_id` fixo, confere a empresa com o token da pessoa, título "Assistente de IA · ..." | `guardar` em `agentes-conta-servidor.ts` |
| Aprovação humana: `importar_xml` vai anotado `readOnlyHint: false` (Claude e ChatGPT pedem confirmação) e as instruções mandam perguntar antes de `guardar` | catálogo e `INSTRUCOES_CONTA` |
| Mesma regra de quem pode importar do site (fase de testes, assinatura...) | `decidirImportacao` |
| Auditoria: cada uso de ferramenta privada vira "Assistente de IA usou a conta" (ferramenta + id do assistente, sem pergunta nem número); mudança de permissões também | `registrarAssistente`, `registrarPermissoesAssistentes` em `auditoria.ts` |
| Limites: 120 pedidos/min por IP antes de conferir o token; 60/min por conta; mensagem até 3 MB | rota e `agentes-conta-servidor.ts` |
| XML só na memória, nunca em log; recusa DOCTYPE/ENTITY | `importarXml` |
| A pessoa vê e desconecta os assistentes em Minha conta → Acesso e segurança → Assistentes de IA | `AssistentesIA.tsx` (`auth.oauth.listGrants` / `revokeGrant`) |

Risco que sobrava, reavaliado na revisão de segurança 3 (dez/2026): o token do assistente é um token de conta do Supabase. No **site**, todas as rotas da pessoa (`/api/conta/*`, `/api/assinatura`, importação) recusam esse token: `usuarioDoPedido` em `supabase-servidor.ts` só aceita a sessão do site. No **banco**, as regras do SQL do T67 fecham gravação e leitura sensível. Na **API de login do Supabase**, o código atual do Supabase Auth (`internal/api/api.go`, rotas `/user`) só aceita token de assistente para LER a conta (`GET /user`); trocar senha ou e-mail (`PUT /user`), fatores de 2FA, identidades e sair recusam token de cliente OAuth. Isso é do Supabase, não nosso: depois de ligar o OAuth Server, vale conferir uma vez em produção (passo no `docs/seguranca.md`). Se um dia o Supabase voltar atrás, o caminho é o site emitir os próprios tokens (servidor OAuth próprio).

### Configuração (uma vez, no Supabase)

Feita pelo Mateus, clique por clique, em `/mnt/project-files/PARA-FAZER-MATEUS.txt` (seção T67): ligar o OAuth Server com Authorization Path `/oauth/consent` e registro dinâmico, liberar o endereço de volta e colar o SQL `20261210180000`. Sem isso, `/api/mcp/conta` responde 503 ou 401 e o conector público continua igual.

## Portal e chaves de API (T68, etapa 4)

- **Portal**: `/desenvolvedores` (`src/app/desenvolvedores/page.tsx`): exemplos curl/JS/Python, resposta de exemplo calculada pelo porte no build, rotas e limites lidos do catálogo, MCP (Claude Code, `mcp.json`), chaves, erros e versões.
- **Chave opcional**: `X-Api-Key: cr_...` ou `Authorization: Bearer cr_...`. Sem chave: limite por IP (`LIMITES_API`). Com chave: `LIMITES_COM_CHAVE` (10x) por chave, cabeçalho `X-Limite-Por-Minuto`, resposta `Cache-Control: private` e uso contado em `uso_api_diario` (rota + ok/erro). Chave errada/revogada: 401. Banco fora: 503.
- **Código**: `chaves-api.ts` (puro), `chaves-api-servidor.ts` (conferência com memória de 60 s, `contar_uso_api` via `after`), `agentes-acesso.ts` (`controlar`), rota `/api/conta/chaves`, tela `ChavesApi.tsx` em `/conta/desenvolvedor`.
- **Banco**: SQL `20261210200000_chaves_api.sql` (só sha-256; até 5 ativas; uso 13 meses).

## Agentic completo (T69, etapa 5)

- **Conciliação** (`conciliacao.ts`): destaque lido do XML (`nfe.ts`, campo `destacado`: NF-e `gIBSCBS/gCBS/vCBS` + `gIBSCBS/vIBS`; NFS-e nacional `totCIBS/gCBS/vCBS` + `totCIBS/gIBS/vIBSTot`) comparado com o porte. Até 1 centavo por item = confere. Notas de 2026 não são comparadas (alíquota de teste × simulação de 2027). Sem destaque não vira zero.
- **Pendências**: `acompanhar_pendencias` reaproveita os achados de `identificar_divergencias` (`achadosDaCarga`) e soma conciliação, mês fechado sem nota e pedidos esperando. A tela `/conta/pendencias` lê a mesma função por `GET /api/conta/pendencias`.
- **Aprovação humana**: `pedir_aprovacao` grava em `aprovacoes_assistente` (servidor, dono fixo). A pessoa decide em `/conta/pendencias`; `POST /api/conta/aprovacoes` recusa token de assistente, marca a decisão antes de executar (um clique só), apaga os dados do pedido e executa com a chave secreta. Vence em 7 dias; até 20 esperando.
- **Banco**: SQL `20261210220000_aprovacoes_assistente.sql` (depois dos SQLs do T67 e T68).

## Próximas etapas (não feitas agora)

Da proposta "agentic first", as etapas 1 (API), 2 (MCP público), 3 (MCP com login, T67), 4 (portal e chaves de API, T68) e 5 (pendências, conciliação e aprovação humana, T69) estão feitas. O que segue fica registrado para quando houver assinantes:

1. **Modelo de receita sugerido**: calculadora e MCP público grátis com limite; API de volume, lote de notas, ERPs e várias empresas na assinatura. **Decisão do T04** (preço e planos).

## Manutenção

- Mudou a calculadora, a alíquota ou o dicionário? Nada a fazer aqui: as ferramentas leem as mesmas fontes que o site. Os testes (`agentes.test.ts`) conferem que a simulação da API dá os mesmos centavos que o motor.
- Ferramenta nova: adicione a função em `agentes.ts`, a entrada em `FERRAMENTAS` (`agentes-ferramentas.ts`), a rota em `src/app/api/v1/` e o caminho em `agentes-openapi.ts` (o teste confere que cada ferramenta tem uma operação no OpenAPI). Suba `VERSAO_API` se um campo existente mudar de sentido ou sumir.
- Versão nova do protocolo MCP: acrescente em `VERSOES_MODERNAS` ou `VERSOES_LEGADAS` depois de ler o changelog da especificação, e rode `agentes-mcp.test.ts`.
