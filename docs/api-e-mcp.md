# API pública e servidor MCP (T65)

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
| `simular_tributos` | `POST /api/v1/simular` | CBS e IBS de uma venda. Entrada: `valor`, `uf`, `cidade` (ou `municipio` IBGE), `atividade` em palavras (ou `codigo` NCM/NBS + `cClassTrib`), `data` opcional |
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

Resposta (resumo): CBS R$ 62,40, IBS R$ 0,60, total R$ 63,00 (6,3% da venda), redução de 40% (art. 275 da LC 214/2025), calculadora 1.7.3, CBS 10,4% provisória.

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
- **LGPD**: nenhuma ferramenta pede nome, CPF, CNPJ, e-mail ou nota. Nada é gravado em banco nem em log (não registramos as consultas). O IP só serve para o limite de pedidos e some da memória em 1 minuto, igual às rotas que já existiam. Por isso `privacidade.ts` e `VERSAO_TERMOS` não mudaram. Se uma ferramenta futura receber dado da empresa, ela entra no inventário e na regra 9 do `AGENTS.md`.

## Próximas etapas (não feitas agora)

Da proposta "agentic first", as etapas 1 (API) e 2 (MCP público) estão neste ticket. As seguintes ficam registradas para quando houver assinantes:

1. **MCP autenticado (etapa 3)**: ferramentas privadas `consultar_notas_fiscais`, `apurar_periodo`, `identificar_divergencias`, `importar_xml`, `gerar_relatorio`. Exige OAuth 2.1 conforme a [autorização do MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) (o Supabase Auth pode ser o servidor de autorização), permissão por ferramenta, isolamento por conta e empresa (RLS que já existe), registro de cada operação no registro de atividades (T48), entrada no inventário LGPD e nova `VERSAO_TERMOS`. Ações que gravam pedem confirmação humana.
2. **Portal para desenvolvedores (etapa 4)**: página no site explicando a API e o MCP, chaves de API para volume alto e métricas de uso.
3. **Modelo de receita sugerido**: calculadora e MCP público grátis com limite; API de volume, lote de notas, ERPs e várias empresas na assinatura. **Decisão do T04** (preço e planos).

## Manutenção

- Mudou a calculadora, a alíquota ou o dicionário? Nada a fazer aqui: as ferramentas leem as mesmas fontes que o site. Os testes (`agentes.test.ts`) conferem que a simulação da API dá os mesmos centavos que o motor.
- Ferramenta nova: adicione a função em `agentes.ts`, a entrada em `FERRAMENTAS` (`agentes-ferramentas.ts`), a rota em `src/app/api/v1/` e o caminho em `agentes-openapi.ts` (o teste confere que cada ferramenta tem uma operação no OpenAPI). Suba `VERSAO_API` se um campo existente mudar de sentido ou sumir.
- Versão nova do protocolo MCP: acrescente em `VERSOES_MODERNAS` ou `VERSOES_LEGADAS` depois de ler o changelog da especificação, e rode `agentes-mcp.test.ts`.
