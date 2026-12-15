# Documentação do projeto

Comece pelo [guia de agentes](../AGENTS.md), consulte o [backlog](backlog.md) e abra o [ticket](tickets/README.md) antes de programar. Os documentos descrevem o estado das branches de trabalho; funcionalidades em PR não estão publicadas automaticamente.

| Documento | Conteúdo |
|---|---|
| [Plano de implementação](plano-implementacao.md) | Ordem dos tickets, marcos gratuito e pago, dependências e evidências |
| [Tickets](tickets/README.md) | Histórias, critérios de aceite, dependências e status |
| [Arquitetura](arquitetura.md) | Componentes, fluxo de cálculo e vocabulário técnico |
| [Decisões](decisoes.md) | Escolhas e seus motivos |
| [Skills](skills.md) | Pesquisa de skills, disponibilidade e aplicação por ticket |
| [Conteúdo editorial](conteudo.md) | Fontes, rotas e manutenção dos artigos e glossário |
| [Divulgação orgânica](divulgacao-organica.md) | Plano de 2 semanas com R$ 0: canais, calendário, roteiros, posts, pautas SEO e medição |
| [Marketing automatizado](../marketing/README.md) | Agenda de posts aprovada por PR e publicada pelas APIs oficiais (T74); o que precisa ser fornecido, clique por clique |
| [Busca](busca.md) | Dicionário, consulta oficial, vigências, API e limites |
| [Banco](banco.md) | Preparação Supabase, esquema, permissões e bloqueios de provisionamento |
| [Monitoramento e backup](monitoramento.md) | Sentry, `/api/saude`, alerta de site fora do ar, backup e restauração |
| [Marca](marca.md) | "Calcula Reforma by mkautobots": selo, arquivos, regras de uso, licenças das imagens e a busca no INPI (T46) |
| [Login por e-mail](login-email.md) | Senha, link e código de acesso; correção do link aberto em outro aparelho; passos do painel do Supabase (T13) |
| [Lançar com custo zero](lancamento-custo-zero.md) | Ordem do lançamento de hoje, serviços grátis e quando deixam de ser, plano de conteúdo orgânico (T44) |
| [Checklist de lançamento](lancamento.md) | O que precisa estar pronto antes de abrir a assinatura |
| [Diário de desenvolvimento](diario/README.md) | Histórico das entregas, evidências e pendências |
| [Deploy](deploy.md) | Configuração de produção e indexação |
| [Manutenção](manutencao.md) | Atualização do motor, tabelas e atividades |
| [Estratégia da assinatura](estrategia-assinatura.md) | Pesquisa de referências internacionais, proposta paga e plano de validação comercial |
| [Guardar histórico](guarda-de-historico.md) | O que a LC 214 exige de guarda e prazos, o que é exagero e textos de marketing honestos (T43) |
| [Segurança](seguranca.md) | Revisão de segurança, o que foi corrigido, tarefas nas contas e limitações |
| [Registro de atividades](auditoria.md) | Trilha de auditoria: o que fica registrado, quem grava, prazo, onde ver e consultas prontas |
| [API e MCP](api-e-mcp.md) | API pública, OpenAPI e servidor MCP para agentes de IA; como conectar no Claude e no ChatGPT; limites e próximas etapas (T65) |
| [Acesso](acesso.md) | Quem pode usar o quê: simulação grátis, prévia, assinatura e `MODO_ACESSO` (T37) |
| [LGPD](lgpd.md) | Dados pessoais: registro das operações, bases legais, retenção, direitos, incidente e regra para quem mexe no projeto |
| [Relatório](relatorio.md) | Relatório do período para o contador (T27): PDF, planilha, campos e garantias dos centavos |
| [Funil](funil.md) | Etapas medidas sem dado pessoal, como ler e canal de sugestões (T22) |

## Fluxo de uma entrega

1. Leia o ticket e suas dependências. Registre o escopo e as suposições no diário da entrega.
2. Escolha as skills pertinentes em `skills.md`. Leia o `SKILL.md` disponível no ambiente antes de usá-lo. Registre versão ou localização da fonte consultada quando possível.
3. Implemente na branch de trabalho e mantenha código, fontes e documentação juntos. As regras do motor e os testes dourados continuam protegidos por `AGENTS.md`.
4. Execute as verificações adequadas. Anote comandos, resultados e limites reais: tentativa não é aprovação e revisão automatizada não equivale à revisão de contador.
5. Atualize o ticket, o índice de tickets, o backlog e o diário. Atualize decisões, arquitetura e guias operacionais quando o comportamento mudar.
6. Abra PR com escopo, evidências e pendências. Mateus revisa e decide o merge. Depois da publicação, registre URL, commit e verificações de produção.

O histórico do Git preserva o detalhe de cada alteração; o diário explica o que a entrega permite fazer e o que ainda precisa ser conferido. Não registre segredos, dados de clientes ou credenciais nos documentos.
