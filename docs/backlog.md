# Backlog e status

Atualização editorial de 10/12/2026 (T30): artigo sobre ajuste fiscal e relação com CBS/Imposto Seletivo. [Evidências](diario/2026-12-10-artigo-ajuste-fiscal.md).

## Plano vigente para implementar

A prioridade é tornar o site confiável e utilizável, depois abrir a entrega paga e aprender com aquisição orgânica. O [plano de implementação](plano-implementacao.md) é a ordem vigente; não há requisito de dez empresas, parceiros ou verba de anúncio.

| Ticket | Marco | Estado | Issue |
|---|---|---|---|
| [T20](tickets/T20-seo-tecnico-e-medicao.md) · Publicar o domínio oficial com indexação verificável | A | ✅ No ar: domínio, sitemap, canônicas e Search Console conferidos (01/12) | https://github.com/SenhorMk/impostometro/issues/11 |
| [T33](tickets/T33-site-claro-e-confiavel.md) · Apresentar um site claro e confiável com oferta verdadeira | A | ✅ No ar (conferido em 01/12) | https://github.com/SenhorMk/impostometro/issues/10 |
| [T21](tickets/T21-termos-privacidade-e-aviso-nao-oficial.md) · Publicar identidade contato e informações de uso verdadeiras | A | ✅ Publicado; revisão jurídica segue no T40 | https://github.com/SenhorMk/impostometro/issues/12 |
| [T38](tickets/T38-jornada-acessivel-e-sem-falhas.md) · Validar navegação cálculo e importação no celular e computador | A | 🟡 Jornada grátis verificada; falta repetir com a cobrança ligada (depende do T14) | https://github.com/SenhorMk/impostometro/issues/13 |
| [T07](tickets/T07-backup-diario-e-monitoramento.md) · Operar com verificação de saúde e recuperação dos dados | A | 🟡 Saúde no ar; faltam Sentry, alerta e backup com restauração (Mateus) | https://github.com/SenhorMk/impostometro/issues/14 |
| [T13](tickets/T13-login-com-link-por-e-mail.md) · Validar o acesso real por e-mail e esconder provedores indisponíveis | B | 🟡 Login no ar e testado (01/12); falta testar apagar uma conta descartável (Mateus) | https://github.com/SenhorMk/impostometro/issues/15 |
| [T15](tickets/T15-cadastro-minimo-da-empresa.md) · Validar empresa e isolamento entre contas reais de teste | B | ✅ Validado no banco de produção (01/12) | https://github.com/SenhorMk/impostometro/issues/16 |
| [T14](tickets/T14-assinatura-recorrente-e-limite-do-plano.md) · Concluir Asaas com pagamento acesso e cancelamento verificáveis | B | 🟡 Código pronto; falta o teste no sandbox do Asaas (Mateus) | https://github.com/SenhorMk/impostometro/issues/17 |
| [T37](tickets/T37-acesso-gratis-previa-e-assinatura.md) · Separar acesso gratuito prévia e assinatura no servidor | B | ✅ No ar: MODO_ACESSO=previa conferido em produção | https://github.com/SenhorMk/impostometro/issues/18 |
| [T34](tickets/T34-periodo-e-integridade-das-notas.md) · Preparar o período e mostrar a cobertura real das notas | B | ✅ No ar (PR 32) | https://github.com/SenhorMk/impostometro/issues/19 |
| [T35](tickets/T35-premissas-e-classificacoes-confirmadas.md) · Registrar premissas e confirmação das classificações | B | ✅ No ar (PR 32) | https://github.com/SenhorMk/impostometro/issues/20 |
| [T18](tickets/T18-historico-de-calculos.md) · Integrar histórico com reabertura fiel e isolamento | B | ✅ Validado no banco de produção (01/12) | https://github.com/SenhorMk/impostometro/issues/21 |
| [T27](tickets/T27-relatorio-revisavel-do-periodo.md) · Entregar relatório revisável do período em PDF e planilha | B | ✅ No ar (PR 37) | https://github.com/SenhorMk/impostometro/issues/22 |
| [T36](tickets/T36-cenarios-versionados-e-comparacao.md) · Comparar cenários da mesma análise preservando premissas | C | ✅ Revisões e cálculos do histórico comparáveis | https://github.com/SenhorMk/impostometro/issues/23 |
| [T43](tickets/T43-linha-do-tempo-do-historico.md) · Linha do tempo do histórico, planilha para o contador e anotações | B | 🟡 Código em PR; SQL 20261130120000 pendente | (PR do T43) |
| [T22](tickets/T22-funil-medido-e-checklist-de-lancamento.md) · Medir os primeiros usos e recolher feedback sem recrutar empresas | A | ✅ No ar; SQL aplicado e CONTATO_EMAIL criado | https://github.com/SenhorMk/impostometro/issues/24 |
| [T30](tickets/T30-conteudo-util-e-divulgacao-organica.md) · Publicar conteúdo útil e preparar divulgação orgânica sustentável | C | 🟡 Páginas conferidas; esperando dados do Search Console e revisão contábil | https://github.com/SenhorMk/impostometro/issues/25 |
| [T40](tickets/T40-lgpd-politica-e-registro.md) · Cumprir a LGPD: política completa, registro das operações e canal do titular | A/B | 🟡 Controlador identificado; falta revisão de advogado (Mateus) | https://github.com/SenhorMk/impostometro/issues/33 |
| [T41](tickets/T41-direitos-do-titular-na-conta.md) · Direitos do titular em Minha conta: baixar meus dados e aceite de cada versão | B | 🟡 SQL aplicado; falta teste com conta real (Mateus) | https://github.com/SenhorMk/impostometro/issues/34 |
| [T42](tickets/T42-retencao-e-contas-inativas.md) · Retenção: apagar contas inativas automaticamente | B | 🟡 Limpeza mensal ativa no banco; falta confirmar 24 meses (Mateus) | https://github.com/SenhorMk/impostometro/issues/35 |
| [T44](tickets/T44-lancamento-custo-zero.md) · Lançar o MVP com custo zero | A | 🟡 Plano e código em PR; passos de painel com o Mateus ([`lancamento-custo-zero.md`](lancamento-custo-zero.md)) | (PR do T44) |
| [T45](tickets/T45-area-da-conta.md) · Área da conta completa (menu, cobranças, e-mail, segurança e privacidade) | B | 🟡 Na main (PR #48); Supabase configurado; teste da troca de e-mail com conta real pendente | https://github.com/SenhorMk/impostometro/pull/48 |
| [T47](tickets/T47-segunda-revisao-de-seguranca.md) · Segunda revisão de segurança (banco, rotas, webhook, login, segredos), com testes em produção | A | 🟡 Código em PR; SQL 20261201200000 e tarefas de conta com o Mateus ([`seguranca.md`](seguranca.md)) | (PR do T47) |
| [T48](tickets/T48-registro-de-atividades.md) · Registro de atividades: quem fez o quê e quando, só leitura, 6 meses ([`auditoria.md`](auditoria.md)) | A | 🟡 Código em PR; SQL 20261201220000 com o Mateus | (PR do T47/T48) |
| [T49](tickets/T49-lista-de-espera-sem-conta.md) · Lista de espera sem conta: só o e-mail, Turnstile no servidor, guarda de 6 meses, desinscrição sem login | A | 🟡 No ar: SQL e variáveis conferidos em 06/12; botão da home aponta para `/lista-espera` no PR do T50/T51 | — |
| [T54](tickets/T54-lista-de-espera-confirmacao-email.md) · Confirmação por e-mail da lista de espera (double opt-in), e-mail com a marca, página /lista-espera | A | 🟡 No ar (PR #60): SQL 20261205120000 e as 3 variáveis conferidos em 06/12; falta um teste real com e-mail | T49 |
| [T60](tickets/T60-preencher-simulacao-pela-foto-da-nota.md) · Preencher a simulação pela foto da nota: leitura no aparelho, chave conferida pelo dígito verificador, a pessoa confere antes de calcular | C | 🟢 PR #65 na main; fase 2 (fotos reais da internet, QR no iPhone) em PR; falta teste no celular | — |
| [T62](tickets/T62-varias-empresas-por-conta.md) · Várias empresas por conta: troca rápida, histórico e planilha por empresa, importação reconhece o CNPJ, isolamento testado no banco | B | 🟡 PR #66 (06/12); SQL 20261206150000 depois do merge; limite por plano = Decisão do T62 | T15, T18 |
| [T66](tickets/T66-conector-ia-visivel-no-site.md) · Conector de IA evidente no site: página `/ia` com endereço para copiar e passo a passo, seção na página inicial, menu, rodapé e ajuda | C | ✅ No ar (PR #74, 10/12) | T65 |
| [T67](tickets/T67-conector-ia-com-login.md) · Conector de IA com login: `/api/mcp/conta` com OAuth 2.1 do Supabase, 6 ferramentas privadas (empresas, notas, apuração, divergências, relatório, importar XML), permissões por ferramenta/empresa, auditoria e regras do banco que impedem o assistente de gravar | C | ✅ Merged (PR #75, 10/12); falta 1 SQL + ligar o OAuth Server no Supabase | T65, T66 |
| [T68](tickets/T68-portal-desenvolvedores.md) · Portal para desenvolvedores: `/desenvolvedores` (exemplos, rotas, limites, MCP), chaves de API grátis com limite 10x e uso por dia em Minha conta → API e integrações | C | ✅ Merged (PR #76, 10/12); falta 1 SQL | T65, T67 |
| [T69](tickets/T69-agentic-completo.md) · Agentic completo: `acompanhar_pendencias` + tela Pendências e aprovações, `conciliar_notas` (CBS/IBS destacado na nota × calculado) e `pedir_aprovacao`/`ver_aprovacoes` (o assistente pede, a pessoa aprova no site) | C | 🟡 Em PR (10/12); 1 SQL | T67 |
| [T70](tickets/T70-imposto-seletivo.md) · Imposto Seletivo: produtos com IS (bebidas, fumo, veículos, minerais) davam erro e nem a CBS/IBS saía; revenda agora calcula (200007, CFOP no XML), fabricação fica "não calculado" até a Receita publicar as alíquotas; página `/imposto-seletivo` | B | 🟡 Em PR (10/12); sem SQL | T08, T17 |
| [T72](tickets/T72-conteudo-post-instagram-2027.md) · Conteúdo do post do Instagram conferido na fonte: 5 guias novos (o que muda em 2027, split payment, Simples na emissão da nota, aluguel por temporada, CIB), 4 perguntas na ajuda, IPI no `/imposto-seletivo` | B | 🟡 Em PR (14/12); sem SQL | T19, T63 |
| [T73](tickets/T73-saude-conversao-busca-banco.md) · Melhorias do relatório de saúde: próximo passo depois do cálculo, busca tolerante (plural, digitação, parecidos, CNAE, 6 atividades), estado/cidade, funil e buscas só pelo servidor, Speed Insights | B | 🟡 Em PR (14/12); 1 SQL depois do deploy | T10, T22, T38, T71 |
| [T74](tickets/T74-marketing-automatizado.md) · Marketing automatizado: agenda de posts em `marketing/`, aprovada por merge e publicada no LinkedIn e no Instagram pelas APIs oficiais; gerador de carrossel; primeira semana e roteiros | B | 🟡 Em PR (14/12); sem SQL; 4 segredos no GitHub | T30, T72 |
| [T75](tickets/T75-guia-credito-fornecedor.md) · Guia "em 2027, o crédito de CBS depende do fornecedor": exemplo da loja de roupas calculado pelo porte, regime regular × Simples × irregular, artigos da LC 214 e LC 123, pergunta na ajuda | B | 🟡 Em PR (17/12); sem SQL | T19, T63, T72 |
| [T76](tickets/T76-conteudo-dos-videos-2027.md) · Conteúdo dos 4 vídeos de 2027: crédito do estoque (calculadora), comparação 2026 x 2027 (porte + PIS/Cofins da lei), guias MEI, Pix e notas de débito/crédito, checklist por regime com PDF, 7 termos no glossário | B | 🟡 Em PR (17/12); sem SQL | T19, T55
| [T77](tickets/T77-ferramentas-visiveis.md) · Ferramentas à vista: página `/ferramentas`, página própria para as 6 ferramentas que estavam dentro de guias, grade na página inicial, botão no cabeçalho, menu no celular e "Suas ferramentas" na conta | B | 🟡 Em PR (17/12); sem SQL | T45, T63, T76
| [T78](tickets/T78-voltar-para-conta-e-importacoes.md) · Caminho de volta para a conta: faixa "← Voltar para..." com atalhos fora da conta, aviso "Guardado no histórico de X" com link direto, "+ Nova importação" e importações guardadas no começo de `/importar` | B | 🟡 Em PR (18/12); sem SQL | T45, T62, T77
| [T79](tickets/T79-adiamento-stf-marco-2027.md) · STF adiou a cobrança da CBS, do IBS e do Imposto Seletivo para 01/03/2027: data única em `lib/calendario.ts`, simulação usa 01/03/2027, conciliação não compara janeiro e fevereiro, textos e aviso na página inicial | A | 🟡 Em PR (23/12); sem SQL | T19, T69, T70 |
| [T71](tickets/T71-revisao-seguranca-3.md) · Revisão de segurança 3: assistente de IA não entra mais nas rotas de assinatura e importação, alerta na tela de autorização para assistente desconhecido, varredura automática (RLS, limites, tokens, segredos) e CodeQL na CI | C | 🟡 Em PR (10/12); sem SQL novo | T47, T67 |
| [T65](tickets/T65-api-publica-e-mcp.md) · API pública (OpenAPI) e servidor MCP público para agentes de IA (ChatGPT, Claude): 5 ferramentas só de leitura com a calculadora oficial e transparência total | C | ✅ No ar (PR #73, merge 10/12; `/api/mcp` testado em produção) | T08, T08b, T10 |
| [T64](tickets/T64-fase-de-testes-tudo-liberado.md) · Fase de testes: quem entra na conta usa tudo grátis (assinatura em pausa, código intacto) | A | 🟡 Em PR (09/12); sem SQL e sem mudar variável | T37 |
| [T63](tickets/T63-central-de-ajuda.md) · Central de ajuda (`/ajuda`): guia passo a passo de cada função com prints, perguntas frequentes, como dar opinião e links nos pontos onde a pessoa trava | A | ✅ No ar (PR #69 e #72, 10/12); sem SQL nem variável nova | T45, T59, T60, T62 |
| [T50](tickets/T50-demonstracao-publica.md) · Demonstração pública: um mês fictício de notas calculado, sem conta (`/demonstracao`) | A | 🟡 Em PR (06/12) | — |
| [T51](tickets/T51-hero-resultado-e-oferta.md) · Da primeira simulação à experiência mensal: links para lista de espera e demonstração, aviso do Simples | A | 🟡 Parte em PR (06/12); falta a oferta vinda de `/api/acesso` | — |
| [T55](tickets/T55-preciso-de-cnpj-em-2027.md) · Guia e teste "Preciso de CNPJ em 2027?" para quem passa a ser contribuinte | C | 🟡 Código em PR; revisão contábil pendente | — |
| [T25](tickets/T25-importar-nfs-e-nacional.md) · Importar a NFS-e do padrão nacional (Emissor Nacional): serviço calculado por NBS, cancelamento por evento | C | 🟡 Em PR (06/12); falta prova com XML real | T16, T17 |
| [T59](tickets/T59-painel-do-mes.md) · Painel do mês na conta: CBS e IBS por mês, comparação, por produto e o que ficou de fora (lê o histórico, sem SQL) | B | 🟡 Em PR; falta conferir com conta real | https://github.com/SenhorMk/impostometro/pull/64 |
| [T39](tickets/T39-criterios-de-lancamento-gratuito-e-pago.md) · Registrar os critérios e evidências dos dois lançamentos | A | ✅ Lista mantida em lancamento.md (reconferida em 01/12) | https://github.com/SenhorMk/impostometro/issues/26 |

Os quadros originais abaixo registram o planejamento anterior e serão reconciliados conforme cada entrega; a ordem desta revisão prevalece. Nenhum critério novo foi marcado como concluído nesta decomposição.

## Histórico do planejamento


**Cada ticket tem um arquivo em [`docs/tickets/`](tickets/README.md)**, com história, critérios de aceite (marcados quando prontos), prioridade, pontos e dependências. Este arquivo é o **resumo do status**: atualize-o junto com o arquivo do ticket em cada pull request. (Fonte original: [Backlog do MVP](https://claude.ai/artifact/Hr4U1WJddcMCdYTgVGzvJy).)

Legenda: ✅ feito · 🟡 em andamento ou parcial · ⏳ a fazer · 🧑 depende do Mateus

Lançamento 1 (calculadora grátis pública): meta 23/12/2026. Lançamento 2 (assinatura + XML): meta 25/01/2027.

## Sprint 0 · Estudo e decisões

| ID | Ticket | Status | Notas |
|---|---|---|---|
| T01 | Rodar o motor oficial e medir RAM e tempo | ✅ | v1.7.2, 12 ms por cálculo, ~600 MB. `calculadora/` |
| T02 | 30 operações de referência (testes dourados) | ✅ | `testes-dourados/`. 6 conferidas à mão; falta revisão de contador |
| T03 | Tabela de alíquotas 2027 versionada | ✅ | `site/src/dados/aliquotas.json`. CBS 10,4% (referência 10,5% da Resolução do Senado nº 61/2026, publicada no DOU em 11/12/2026), oficial desde 13/12/2026 |
| T04 | Nome, domínio, preço, regime, quem programa | 🧑 | marca decidida em 01/12/2026: "Calcula Reforma by mkautobots" no domínio `calculareforma.mkautobots.site` (T46, [`marca.md`](marca.md)); preço ainda provisório em `site/src/lib/config.ts` |
| T46 | Marca com o selo mkautobots e imagens do site | 🟡 | logo, favicon, imagem de compartilhamento, e-mails e 3 ilustrações na main (PR #49); busca no INPI com o Mateus |

## Sprint 1 · Infra e motor

| ID | Ticket | Status | Notas |
|---|---|---|---|
| T05 | Vercel e Supabase | 🟡 | site no ar na Vercel (projeto `impostometro`, deploy automático da `main`). Supabase criado e registro do T10 validado no site local; login pendente ([`banco.md`](banco.md)). Domínio depende do T04 |
| T06 | Repositório, CI e deploy automático | ✅ | CI (`.github/workflows/`) com comparação porte × oficial; a Vercel publica a `main` e gera prévia de cada PR (comentário do bot da Vercel no PR #6) |
| T08b | Porte da calculadora para TypeScript (roda dentro do site) | ✅ | `site/src/motor/`. 1.519 de 1.519 pedidos idênticos à oficial 1.7.3 (10/12/2026). Atualização em [`manutencao.md`](manutencao.md) |
| T08 | Serviço de cálculo | ✅ | `site/src/lib/motor.ts`, agora chamando o porte. Quem está logado tem cada cálculo guardado no histórico (T18) |

## Sprint 2 · Calculadora grátis

| ID | Ticket | Status | Notas |
|---|---|---|---|
| T09 | Testes dourados no CI | ✅ | `calculadora.yml` |
| T10 | Busca "o que você vende?" | ✅ | 52 atividades + busca nas 11 mil NCM/NBS oficiais com descrição e tratamento especial + busca de classificações (cClassTrib) + registro das buscas sem resultado no Supabase (RLS, retenção de 30 dias). Detalhes em `docs/busca.md` |
| T11 | Simulação rápida sem cadastro | ✅ | página inicial. Medir tempo de carga em produção |

## Sprint 3 · Lançamento 1

| ID | Ticket | Status | Notas |
|---|---|---|---|
| T12 | "Como chegamos nisso" | ✅ | `Resultado.tsx` |
| T19 | 5 artigos base e glossário | 🟡 | cinco artigos, glossário, fontes oficiais, links e metadados implementados; revisão contábil pendente. Fontes em `docs/conteudo.md`; evidências no diário |
| T20 | SEO técnico, Search Console e medição | 🟡 | títulos, descrição, FAQ, sitemap, robots e canônicas feitos. `SITE_URL` configura o endereço; prévias e ambientes sem URL ficam fora da indexação. Falta: configurar URL de produção, Search Console e Plausible/GA |
| T21 | Termos, privacidade e aviso "não oficial" | 🟡 | rodapé feito; termos e privacidade são rascunhos para advogado revisar |
| T07 | Backup e monitoramento | 🟡🧑 | Sentry e `/api/saude` prontos no código; falta criar Sentry e alerta, e o backup ([`monitoramento.md`](monitoramento.md)) |

## Sprints 4 a 6 · Conta, assinatura e XML

| ID | Ticket | Status | Notas |
|---|---|---|---|
| T13 | Login com link por e-mail e Google | 🟡 | `/entrar` e `/conta` prontos (aceite dos termos, sair, apagar conta). Tabelas criadas no Supabase; faltam as URLs de login no painel ([`banco.md`](banco.md)) |
| T15 | Cadastro mínimo da empresa | 🟡 | formulário em `/conta`, tabela `empresas` com RLS criada no Supabase |
| T16 | Upload e leitura de XML de NF-e/NFC-e | ✅ | XML lido no navegador (não sai do computador). Com a cobrança ligada, só assinante importa (T14); sem ela, `/importar` é prévia aberta |
| T14 | Assinatura recorrente (Pix e cartão) | 🟡 | Asaas (decisão do Mateus). Assinar, avisos, cancelar e XML só para assinante prontos; tabelas criadas no Supabase; falta ligar o Asaas, testar no sandbox e com R$ 1 ([`banco.md`](banco.md)) |
| T17 | Calcular o lote item a item | ✅ | Total, detalhe por item e confirmação da classificação. 500 notas em 1,7 s. Planilha CSV para o contador |
| T37 | Acesso grátis, prévia e assinatura decididos no servidor | 🟡 | matriz em [`acesso.md`](acesso.md). `MODO_ACESSO` (`previa`, `assinatura`, `fechado`); chave faltando fecha a importação em vez de abrir. Em revisão |
| T18 | Histórico de cálculos | 🟡 | `/conta/historico`: lista, reabrir com as versões e apagar. Falta rodar o SQL no Supabase |
| T22 | Funil medido e checklist de lançamento | 🟡 | contadores por dia sem dado pessoal; checklist em [`lancamento.md`](lancamento.md); página `/contato` (e-mail em `CONTATO_EMAIL`). Falta rodar o SQL e os itens do Mateus no checklist |
| LGPD | Princípios da LGPD em todo o trabalho (T40–T42) | 🟡 | política completa, registro das operações, baixar meus dados, aceite por versão e limpeza de contas inativas. SQL `20261128120000_lgpd.sql` pendente ([`lgpd.md`](lgpd.md)) |
| SEG | Revisão de segurança severa | 🟡 | correções no código e SQL novo em revisão; Mateus roda o SQL e faz as tarefas de conta ([`seguranca.md`](seguranca.md)) |

## Depois do MVP (P2)

T23 aviso automático de versão nova da Receita (abre tarefa para um agente atualizar o porte) · T24 Simples Nacional · T25 NFS-e (nacional em PR; municipal fica para depois) · T26 créditos das compras · T28 alertas · T29 painel de alíquotas · T31 comparar com o imposto atual · T32 painel do contador (base no T62).

## Próximo passo recomendado

Todo o código do MVP existe. O que falta é configuração e revisão, quase tudo do Mateus (lista viva em `PARA-FAZER-MATEUS.txt` nos arquivos do projeto; checklist em [`lancamento.md`](lancamento.md)):

1. 🧑 Rodar as migrações pendentes ([`banco.md`](banco.md)) e ligar o login (URLs no Supabase, variáveis na Vercel).
2. 🧑 Asaas: sandbox, webhook e teste real de R$ 1 (T14).
3. 🧑 Sentry, alerta do `/api/saude` e backup com teste de restauração (T07, [`monitoramento.md`](monitoramento.md)).
4. 🧑 Nome, domínio e preço (T04); depois Search Console e medição (T20).
5. 🧑 Revisão de advogado (T21) e de contador (T02, T19).
6. Conferir a alíquota da CBS depois de 15/12/2026 ([`manutencao.md`](manutencao.md)).

Plano por marcos (gratuito e pago) e tickets T33–T39: [`plano-implementacao.md`](plano-implementacao.md).
