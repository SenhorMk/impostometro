# Tickets do MVP

T30: [atualização editorial sobre ajuste fiscal, 10/12/2026](../diario/2026-12-10-artigo-ajuste-fiscal.md).

## Sequência revisada para lançamento orgânico

A ordem vigente está no [plano de implementação](../plano-implementacao.md), com marcos gratuito e pago separados. Os arquivos abaixo preservam os identificadores existentes; T27 e T30 foram promovidos e T33 a T39 detalham os novos gaps do relatório. Pontos e datas do planejamento original são históricos, sem compromisso atual. Não exigir recrutamento de empresas ou compra de serviços para começar.

## Catálogo

Um arquivo por ticket, com a história, os critérios de aceite (marcados quando prontos), a prioridade, os pontos e as dependências. Fonte original: o [Backlog do MVP](https://claude.ai/artifact/Hr4U1WJddcMCdYTgVGzvJy); **esta pasta é a versão oficial e atualizada**, junto com o resumo em [`../backlog.md`](../backlog.md).

**Como usar:** ao trabalhar num ticket, marque os critérios cumpridos (`- [x]`), mude o Status no arquivo e na tabela abaixo, e atualize o [`backlog.md`](../backlog.md) no mesmo pull request. Ticket novo: copie um arquivo, use o próximo número livre e adicione aqui.

Legenda: P0 = sem isso não lança · P1 = importante, pode atrasar uns dias · P2 = depois do MVP. Pontos antigos precisam de reestimativa; não equivalem a prazo confirmado. Status: ✅ feito · 🟡 parcial · ⏳ a fazer · 🧑 depende do Mateus.

A divulgação gratuita e a abertura da assinatura têm critérios separados no T39; datas serão definidas a partir das entregas verificadas.

| ID | Ticket | Épico | Marco / sprint original | Prioridade | Pontos | Status |
|---|---|---|---|---|---|---|
| [T01](T01-rodar-o-motor-oficial-e-medir.md) | Rodar o motor oficial e medir RAM e tempo | E0 Estudo e decisões | S0 | P0 | 3 | ✅ Feito |
| [T02](T02-montar-30-operacoes-de-referencia-testes.md) | Montar 30 operações de referência (testes dourados) | E0 Estudo e decisões | S0 | P0 | 3 | ✅ Feito |
| [T03](T03-tabela-de-aliquotas-2027-versionada-com.md) | Tabela de alíquotas 2027 versionada, com fonte oficial | E0 Estudo e decisões | S0 | P0 | 2 | ✅ Feito (valor oficial) |
| [T04](T04-decisoes-do-mateus-nome-dominio-preco.md) | Decisões do Mateus: nome, domínio, preço e regime | E0 Estudo e decisões | S0 | P0 | 1 | 🧑 Depende do Mateus |
| [T05](T05-colocar-no-ar-vercel-e-supabase.md) | Colocar no ar: Vercel e Supabase | E1 Infraestrutura | S1 | P0 | 5 | 🟡 Parcial (site no ar na Vercel) |
| [T06](T06-repositorio-ci-e-deploy-automatico.md) | Repositório, CI e deploy automático | E1 Infraestrutura | S1 | P0 | 3 | ✅ Feito |
| [T07](T07-backup-diario-e-monitoramento.md) | Operar com verificação de saúde e recuperação dos dados | Lançamento confiável | A | P0 gratuito básico; P0 assinatura recuperação | A estimar | 🟡 Saúde no ar; faltam Sentry, alerta e backup com restauração (Mateus) |
| [T08](T08-servico-de-calculo.md) | Serviço de cálculo | E2 Motor de cálculo | S1 | P0 | 5 | ✅ Feito (falta gravar no banco) |
| [T08b](T08b-porte-da-calculadora-para-typescript-roda.md) | Porte da calculadora para TypeScript (roda dentro do site) | E2 Motor de cálculo | S1 | P0 | 8 | ✅ Feito |
| [T09](T09-testes-dourados-no-ci.md) | Testes dourados no CI | E2 Motor de cálculo | S2 | P0 | 2 | ✅ Feito |
| [T10](T10-busca-o-que-voce-vende.md) | Busca “o que você vende?” | E3 Calculadora grátis | S2 | P0 | 5 | ✅ Busca e registro validados; deploy no T05 |
| [T11](T11-simulacao-rapida-sem-cadastro.md) | Simulação rápida sem cadastro | E3 Calculadora grátis | S2 | P0 | 5 | ✅ Feito |
| [T12](T12-como-chegamos-nisso.md) | “Como chegamos nisso” | E3 Calculadora grátis | S3 | P0 | 3 | ✅ Feito |
| [T13](T13-login-com-link-por-e-mail.md) | Validar o acesso real por e-mail e esconder provedores indisponíveis | Lançamento confiável | B | P0 assinatura | A estimar | 🟡 Login no ar e testado (01/12); falta testar apagar uma conta descartável (Mateus) |
| [T14](T14-assinatura-recorrente-e-limite-do-plano.md) | Concluir Asaas com pagamento acesso e cancelamento verificáveis | Lançamento confiável | B | P0 assinatura | A estimar | 🟡 Código pronto; falta o teste no sandbox do Asaas (Mateus) |
| [T15](T15-cadastro-minimo-da-empresa.md) | Validar empresa e isolamento entre contas reais de teste | Lançamento confiável | B | P0 assinatura | A estimar | ✅ Validado no banco de produção (01/12) |
| [T16](T16-upload-e-leitura-de-xml-de.md) | Upload e leitura de XML de NF-e/NFC-e | E5 Importação de XML | S4 | P0 | 5 | ✅ Feito |
| [T17](T17-calcular-o-lote-item-a-item.md) | Calcular o lote item a item | E5 Importação de XML | S5 | P0 | 5 | ✅ Feito |
| [T18](T18-historico-de-calculos.md) | Integrar histórico com reabertura fiel e isolamento | Lançamento confiável | B | P0 assinatura | A estimar | ✅ Validado no banco de produção (01/12) |
| [T19](T19-5-artigos-base-e-glossario.md) | 5 artigos base e glossário | E6 Conteúdo e SEO | S3 | P1 | 3 | 🟡 Implementado; revisão contábil pendente |
| [T20](T20-seo-tecnico-e-medicao.md) | Publicar o domínio oficial com indexação verificável | Lançamento confiável | A | P0 gratuito | A estimar | ✅ No ar: domínio, sitemap, canônicas e Search Console conferidos (01/12) |
| [T21](T21-termos-privacidade-e-aviso-nao-oficial.md) | Publicar identidade contato e informações de uso verdadeiras | Lançamento confiável | A | P0 gratuito | A estimar | ✅ Publicado; revisão jurídica segue no T40 |
| [T22](T22-funil-medido-e-checklist-de-lancamento.md) | Medir os primeiros usos e recolher feedback sem recrutar empresas | Lançamento confiável | A | P1 gratuito | A estimar | ✅ No ar; SQL aplicado e CONTATO_EMAIL criado |
| [T33](T33-site-claro-e-confiavel.md) | Apresentar um site claro e confiável com oferta verdadeira | Lançamento confiável | A | P0 gratuito | A estimar | ✅ No ar (conferido em 01/12) |
| [T38](T38-jornada-acessivel-e-sem-falhas.md) | Validar navegação cálculo e importação no celular e computador | Lançamento confiável | A | P0 gratuito e assinatura | A estimar | 🟡 Jornada grátis verificada; falta repetir com a cobrança ligada (depende do T14) |
| [T37](T37-acesso-gratis-previa-e-assinatura.md) | Separar acesso gratuito prévia e assinatura no servidor | Lançamento confiável | B | P0 assinatura | A estimar | ✅ No ar: MODO_ACESSO=previa conferido em produção |
| [T34](T34-periodo-e-integridade-das-notas.md) | Preparar o período e mostrar a cobertura real das notas | Lançamento confiável | B | P0 assinatura | 5 | ✅ No ar (PR 32) |
| [T35](T35-premissas-e-classificacoes-confirmadas.md) | Registrar premissas e confirmação das classificações | Lançamento confiável | B | P0 assinatura | 5 | ✅ No ar (PR 32) |
| [T27](T27-relatorio-revisavel-do-periodo.md) | Entregar relatório revisável do período em PDF e planilha | Lançamento confiável | B | P0 assinatura | A estimar | ✅ No ar (PR 37) |
| [T36](T36-cenarios-versionados-e-comparacao.md) | Comparar cenários da mesma análise preservando premissas | Lançamento confiável | C | P1 após primeira entrega paga | 3 | ✅ Revisões e cálculos do histórico comparáveis |
| [T43](T43-linha-do-tempo-do-historico.md) | Linha do tempo do histórico, planilha para o contador e anotações | Lançamento confiável | B | P1 assinatura | 3 | 🟡 Código em PR; SQL pendente |
| [T30](T30-conteudo-util-e-divulgacao-organica.md) | Publicar conteúdo útil e preparar divulgação orgânica sustentável | Lançamento confiável | C | P1 gratuito | A estimar | 🟡 Páginas conferidas; esperando dados do Search Console e revisão contábil |
| [T40](T40-lgpd-politica-e-registro.md) | Cumprir a LGPD: política completa, registro das operações e canal do titular | LGPD | A e B | P0 assinatura | 3 | 🟡 Controlador identificado; falta revisão de advogado (Mateus) |
| [T41](T41-direitos-do-titular-na-conta.md) | Direitos do titular em Minha conta: baixar meus dados e aceite de cada versão | LGPD | B | P0 assinatura | 3 | 🟡 SQL aplicado; falta teste com conta real (Mateus) |
| [T42](T42-retencao-e-contas-inativas.md) | Retenção: apagar contas inativas automaticamente | LGPD | B | P1 | 1 | 🟡 Limpeza mensal ativa no banco; falta confirmar 24 meses (Mateus) |
| [T39](T39-criterios-de-lancamento-gratuito-e-pago.md) | Registrar os critérios e evidências dos dois lançamentos | Lançamento confiável | A | P0 por marco | 3 | ✅ Lista mantida em lancamento.md (reconferida em 01/12) |
| [T44](T44-lancamento-custo-zero.md) | Lançar o MVP com custo zero | Lançamento confiável | A | P0 gratuito | 3 | 🟡 Plano e código em PR; passos de painel pendentes |
| [T45](T45-area-da-conta.md) | Área da conta completa | Assinatura | B | P1 | 5 | 🟡 Na main; teste da troca de e-mail pendente |
| [T46](T46-marca-mkautobots-e-imagens.md) | Marca "Calcula Reforma by mkautobots" e imagens do site | Lançamento confiável | A | P1 gratuito | 2 | 🟡 Na main; busca no INPI e modelos de e-mail pendentes (Mateus) |
| [T47](T47-segunda-revisao-de-seguranca.md) | Segunda revisão de segurança | Lançamento confiável | A | P0 | 3 | 🟡 Código em PR; SQL e tarefas de conta com o Mateus |
| [T48](T48-registro-de-atividades.md) | Registro de atividades (trilha de auditoria) | Lançamento confiável | A | P0 | 3 | 🟡 Código em PR; SQL com o Mateus |
| [T49](T49-lista-de-espera-sem-conta.md) | Receber o aviso de abertura sem criar conta (lista de espera) | Conversão | A | P0 | — | 🟡 No ar (SQL e variáveis conferidos em 06/12); botão da home aponta para ela a partir do PR do T50/T51 |
| [T54](T54-lista-de-espera-confirmacao-email.md) | Confirmar o e-mail da lista de espera (confirmação dupla, e-mail com a marca) | Conversão | A | P0 | T49 | 🟡 Na main e no ar (variáveis e SQL conferidos em 06/12); falta um teste real com e-mail |
| [T60](T60-preencher-simulacao-pela-foto-da-nota.md) | Preencher a simulação pela foto da nota (OCR no aparelho, com conferência) | Calculadora grátis | C | P1 | T10, T11 | 🟢 Na main (PR #65); fase 2 em PR; falta teste no celular |
| [T50](T50-demonstracao-publica.md) | Mostrar um mês fictício de notas, calculado, sem conta (`/demonstracao`) | Conversão | A | P1 | T16, T17, T27 | 🟡 Em PR |
| [T51](T51-hero-resultado-e-oferta.md) | Levar da primeira simulação à experiência mensal (links, oferta coerente) | Conversão | A | P0 | T49, T50 | 🟡 Parte em PR |
| [T55](T55-preciso-de-cnpj-em-2027.md) | Saber se preciso de CNPJ em 2027 (guia e teste para pessoa física) | Conteúdo | C | P1 | T19 | 🟡 Em PR |
| [T62](T62-varias-empresas-por-conta.md) | Várias empresas na mesma conta, com troca rápida e histórico por empresa (base do T32) | Contador | B | P0 | T15, T18, T48 | 🟡 Em PR #66; SQL depois do merge (Mateus); limite por plano é decisão do Mateus |
| [T64](T64-fase-de-testes-tudo-liberado.md) | Fase de testes: quem entra na conta usa tudo grátis (assinatura em pausa) | Acesso | A | P0 | T37 | 🟡 Em PR |
| [T59](T59-painel-do-mes.md) | Painel do mês: CBS e IBS por mês, por produto e o que ficou de fora | Assinatura | B | P1 | 3 | 🟡 Em PR; falta conferir com conta real |
| [T63](T63-central-de-ajuda.md) | Central de ajuda: passo a passo de cada função com as telas, perguntas frequentes e como dar opinião (`/ajuda`) | Conversão | A | P0 | 2 | ✅ No ar (PR #69 e PR #72) |
| [T65](T65-api-publica-e-mcp.md) | API pública (OpenAPI) e servidor MCP para agentes de IA: simular, comparar, alíquotas, classificação e legislação | Divulgação | C | P1 | 5 | ✅ No ar (PR #73, conferido em produção 10/12) |
| [T66](T66-conector-ia-visivel-no-site.md) | Conector de IA evidente no site: página /ia, seção na página inicial, menu, rodapé e ajuda | Divulgação | C | P1 | 2 | ✅ No ar |
| [T67](T67-conector-ia-com-login.md) | Conector de IA com login (OAuth): o assistente lê a conta (notas, mês, pendências, planilha) e calcula XML enviado na conversa, com permissões e auditoria | Produto | C | P1 | 5 | ✅ Merged (PR #75); falta SQL e ligar o OAuth |
| [T68](T68-portal-desenvolvedores.md) | Portal para desenvolvedores: /desenvolvedores, chaves de API grátis (limite 10x), uso por dia na conta | Produto | C | P2 | 3 | ✅ Merged (PR #76); falta SQL |
| [T69](T69-agentic-completo.md) | Agentic completo: pendências, conciliação (imposto destacado × calculado) e aprovação humana das ações do assistente | Produto | C | P2 | 5 | 🟡 Em PR |
| [T70](T70-imposto-seletivo.md) | Imposto Seletivo: revenda calculada (classificação 200007, CFOP no XML), fabricação "não calculado", página `/imposto-seletivo` com a lista oficial | Produto | B | P1 | 3 | 🟡 Em PR |
| [T71](T71-revisao-seguranca-3.md) | Revisão de segurança 3: token de assistente fora das rotas da pessoa, alerta de assistente desconhecido, testes automáticos de segurança e CodeQL na CI | Segurança | C | P1 | 3 | 🟡 Em PR |
| [T72](T72-conteudo-post-instagram-2027.md) | Conteúdo: split payment, Simples na emissão da nota, aluguel por temporada, CIB e resumo "o que muda em 2027", conferidos na fonte | Conteúdo | B | P1 | 2 | 🟡 Em PR |
| [T73](T73-saude-conversao-busca-banco.md) | Melhorias do relatório de saúde: conversão depois do cálculo, busca tolerante, estado/cidade e proteção do banco | Site + banco | B | P0 | 2 | 🟡 Em PR |
| [T74](T74-marketing-automatizado.md) | Marketing automatizado: posts aprovados por PR e publicados pelas APIs oficiais do LinkedIn e do Instagram | Divulgação | B | P1 | 3 | 🟡 Em PR |
| [T75](T75-guia-credito-fornecedor.md) | Conteúdo: em 2027, o crédito de CBS depende do fornecedor (regular, Simples, irregular), com exemplo do porte | Conteúdo | B | P1 | 1 | 🟡 Em PR |
| [T76](T76-conteudo-dos-videos-2027.md) | Conteúdo e ferramentas dos vídeos de 2027: estoque, 2026 x 2027, MEI, Pix, checklist, notas de débito, glossário | Conteúdo | B | P1 | 2 | 🟡 Em PR |
| [T77](T77-ferramentas-visiveis.md) | Ferramentas à vista: /ferramentas, página própria para cada ferramenta que estava num guia, grade na página inicial, menu no celular e ferramentas na conta | Site | B | P1 | 2 | 🟡 Em PR |
| [T78](T78-voltar-para-conta-e-importacoes.md) | Caminho de volta para a conta e importações guardadas à vista em /importar | Site | B | P1 | 1 | 🟡 Em PR |
| [T79](T79-adiamento-stf-marco-2027.md) | Cobrança da CBS, do IBS e do Imposto Seletivo adiada para 01/03/2027 (STF) | Site | A | P0 | 1 | 🟡 Em PR |

## Marcos de implementação

A ordem, dependências e evidências dos marcos A, B e C estão no [plano de implementação](../plano-implementacao.md). As datas originais não regem esta revisão.

## Depois do MVP (P2)

| ID | Ticket | Por que esperar |
|---|---|---|
| T23 | Aviso automático de versão nova da Receita (abre tarefa para um agente atualizar o porte) | a troca é guiada por `manutencao.md`; a Receita muda quase toda semana, então é o primeiro da fila |
| T24 | Motor do Simples Nacional | a calculadora oficial ainda usa só a primeira faixa do Simples |
| [T25](T25-importar-nfs-e-nacional.md) | Importar NFS-e do padrão nacional | 🟡 em PR (06/12): o padrão nacional virou obrigatório e é a nota do autônomo em 2027; NFS-e municipal continua fora |
| T26 | Estimativa mensal com créditos das compras | exige XMLs de compra e a soma débito menos crédito, que a calculadora não faz |
| T28 | Alertas por e-mail quando a lei ou a alíquota muda | precisa do T23 e de assinantes |
| T29 | Painel de administração de alíquotas | no MVP basta o arquivo versionado do T03 |
| T31 | Comparar com o imposto atual (PIS, Cofins, ICMS, ISS) | lógica toda nossa; a calculadora oficial não faz |
| T32 | Painel do contador com várias empresas | a base (várias empresas por conta) entrou no T62; falta o painel que junta todos os clientes |
