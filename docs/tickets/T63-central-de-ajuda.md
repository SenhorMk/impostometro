# T63 · Central de ajuda: passo a passo de cada função, com as telas (`/ajuda`)

| Campo | Valor |
|---|---|
| Status | ✅ No ar (PR #69, merge em 10/12/2026). Pesquisas prontas no ar (PR #72, 10/12/2026) |
| Marco | A |
| Prioridade | P0 (10 contadores convidados para testar em 06/12/2026; Mateus: "precisamos criar um help para quem não sabe usar") |
| Pontos | 2 |
| Depende de | T10, T16/T17, T25, T27, T43, T45, T55, T59, T60, T62 (as funções que a ajuda explica) |
| GitHub | https://github.com/SenhorMk/impostometro/pull/69 |

## História

Como contador convidado para testar, ou como pessoa que vai precisar de CNPJ em 2027 e nunca usou o site, quero um passo a passo curto de cada função, com as telas, para usar sozinho sem travar e saber como mandar minha opinião.

## Critérios de aceite

- [x] Página pública `/ajuda`, em português simples, com dois caminhos de entrada: "pequeno negócio ou vou precisar de CNPJ" e "contador".
- [x] Um guia por função, cada um com o que faz, se precisa de conta, passos com o nome exato dos botões, dicas e um botão para a função: simular, foto da nota, teste "Preciso de CNPJ", importar XML/zip (inclui NFS-e nacional), relatório para o contador, conta e login, várias empresas, painel do mês, histórico, baixar dados e apagar conta.
- [x] Prints reais das telas (`site/public/ajuda/*.webp`, ~1,3 MB no total). Telas públicas tiradas do site com as notas fictícias de `notas-ficticias-mercadinho.zip`; telas da conta reaproveitadas dos testes do T45/T59/T62 (Supabase simulado, dados fictícios). Nenhum dado pessoal real.
- [x] Perguntas frequentes (custo, é oficial?, MEI e Simples, por que 11,2% e IBS de teste, "não calculado", cClassTrib, NCM, privacidade das notas, senha, valor estranho), com dados estruturados `FAQPage`.
- [x] "Como dar sua opinião": responder o e-mail do convite ou escrever para `CONTATO_EMAIL` (a mesma variável do `/contato`; sem variável nova). Sem ela, aponta para `/contato#sugestao`.
- [x] Links para a ajuda: cabeçalho ("Ajuda" no lugar de "Dúvidas"), rodapé, calculadora ("Como usar"), foto da nota, `/importar`, passo de classificação da importação ("O que é isso?"), menu da conta, painel do mês vazio, histórico vazio, tela de entrar ("Problemas para entrar?") e `/contato`.
- [x] `/ajuda` no sitemap. Link `/ajuda#pergunta` abre a pergunta (inclusive no Safari antigo, `AbrirPergunta.tsx`).
- [x] Sem SQL, sem variável nova, sem fluxo de dados novo (LGPD: `privacidade.ts` e `VERSAO_TERMOS` não mudam).
- [x] Segunda versão (10/12/2026, pedido do Mateus: "deixar mais top"): bloco "Comece aqui: 2 minutos, sem cadastro" com botão "Simular agora"; busca que filtra guias e perguntas no aparelho; cartões separados em "Sem cadastro" e "Com a conta grátis"; um guia por página em `/ajuda/[guia]` (anterior/próximo, migalha, endereço próprio no Google).
- [x] Textos acompanham `MODO_ACESSO` (T64): na fase de testes, conta grátis usa tudo e nada é cobrado; com a cobrança ligada, voltam os textos de assinante.
- [x] A pergunta da alíquota é montada a partir de `aliquotas.json` (hoje CBS 10,4%), para não ficar com número velho. Prints da simulação e da importação refeitos com a CBS de 10,4%.
- [x] Mateus aprovou e o PR #69 entrou no ar em 10/12/2026.
- [x] Pesquisas (10/12/2026, pedido do Mateus: "coloque algumas pesquisas que podem ajudar o usuário"): 10 pesquisas prontas embaixo da busca (um toque preenche), busca mais tolerante (ignora "como", "meu", "de"; título pesa mais), resultados também nos guias da reforma e no glossário ("Para entender o assunto") e 5 perguntas novas com link para o artigo de fonte: o que são CBS e IBS, quanto vou pagar, preciso de CNPJ, quando começa, crédito das compras.

## Transparência e limites

- A ajuda não mostra número calculado próprio: os prints são telas do site com o resultado do porte.
- O guia de importação diz o que ainda não é coberto (Simples, MEI, NFS-e municipal) e que o resultado é simulação.
- Os textos de preço seguem `MODO_ACESSO` (lido no build): `acesso` vale na fase de testes e `acessoAssinatura` quando a cobrança é religada; "Quanto custa?" tem as duas versões em `perguntas(fase)`.
- Endereço de guia que não existe mostra a página de "não encontrado", mas com status 200 (mesmo comportamento de `/artigos/[slug]`: `dynamicParams = false` não é aceito com `cacheComponents`).

## Manutenção (para agentes)

- Texto: `site/src/dados/ajuda.ts`. Página: `site/src/app/ajuda/page.tsx`.
- Mudou um botão, uma tela ou o nome de uma seção? Atualize o passo e o print do guia.
- Refazer prints públicos: `npm run dev` com `MODO_ACESSO=previa`, Playwright em 390 px e `deviceScaleFactor: 2`, print do elemento (esconda `nextjs-portal` e deixe o `header` estático), converta para webp com largura até 720 px (o painel, 1000 px).
