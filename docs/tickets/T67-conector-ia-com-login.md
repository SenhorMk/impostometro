# T67 · Conector de IA com login: o assistente lê a conta (etapa 3 do "agentic first")

| Campo | Valor |
|---|---|
| Status | ✅ Merged (PR #75, 10/12/2026). Falta aplicar o SQL (o conector do Supabase travou na confirmação) e ligar o OAuth Server. Precisa de 1 SQL (`20261210180000_assistentes_ia.sql`) e de ligar o OAuth Server no Supabase (passo a passo em `/mnt/project-files/PARA-FAZER-MATEUS.txt`). Diário: [`../diario/2026-12-10-t67-conector-ia-com-login.md`](../diario/2026-12-10-t67-conector-ia-com-login.md) |
| Marco e prioridade | C · P1 |
| Depende de | T65 (MCP público), T66 (página /ia), T48 (registro de atividades), T62 (várias empresas), T59 (painel do mês) |
| Responsável | Agente de site. Mateus aprova no PR e faz a configuração única no Supabase |

Como dono de empresa ou contador com conta no Calcula Reforma, quero perguntar ao Claude ou ao ChatGPT sobre as MINHAS notas ("quanto deu em março?", "tem nota com problema?", "monte a planilha para o contador") e mandar um XML na conversa, sabendo que o assistente só vê o que eu liberar, não muda nada sem eu pedir e que tudo fica registrado.

## O que foi feito (técnico)

- **Endereço** `POST /api/mcp/conta` (o público `/api/mcp` não mudou). Mesmo servidor MCP (`tratarMcp`), agora com `ConfigMcp` (ferramentas, instruções, limite, tamanho, cache, gancho de auditoria).
- **Login OAuth 2.1** pelo servidor OAuth do Supabase: 401 com `WWW-Authenticate` + metadados RFC 9728 em `/.well-known/oauth-protected-resource/api/mcp/conta` (e na raiz); token conferido com `auth.getUser` e obrigado a ter `client_id` (`agentes-oauth.ts`).
- **Consentimento** em `/oauth/consent` (`AutorizarAssistente.tsx`): entra na conta se precisar (`Entrar` ganhou `destino`), mostra o assistente, o que ele pode e não pode, Autorizar/Recusar.
- **6 ferramentas privadas** (`agentes-conta.ts`, catálogo `agentes-conta-ferramentas.ts`): `listar_empresas`, `consultar_notas_fiscais`, `apurar_periodo`, `identificar_divergencias`, `gerar_relatorio`, `importar_xml`. Reaproveitam painel (`notasDoPainel`, `resumoPorMes`, `produtosDoMes`, `coberturaDoMes`, `planilhaDoMes`) e a importação (`lerNota` → `prepararAnalise` → `aplicarClassificacoes` → `calcularNota` → `calculoLote`). Nada recalculado nas leituras; nada inventado.
- **Isolamento**: leitura com o token da pessoa (RLS). SQL `20261210180000_assistentes_ia.sql`: `e_assistente_de_ia()` + regras restritivas (token de assistente não grava/altera/apaga empresas e cálculos; não lê perfil, assinatura, aceites, atividades) e `apagar_minha_conta`/`aceitar_termos` recusam token de assistente.
- **Permissões** por ferramenta, por empresa e "pode guardar" (`agentes-permissoes.ts`), no `app_metadata` (só a chave secreta escreve), pela rota `PUT /api/conta/assistentes` (recusa token de assistente). Tela em Minha conta → Acesso e segurança → Assistentes de IA (`AssistentesIA.tsx`): endereço, assistentes conectados com Desconectar (`listGrants`/`revokeGrant`), chaves.
- **Aprovação humana**: `importar_xml` anotado `readOnlyHint: false`; guardar exige permissão ligada + `guardar: true`; instruções mandam o assistente confirmar antes. Guardado vai com título "Assistente de IA · ...", `usuario_id` fixo e empresa conferida.
- **Auditoria**: `assistente_ia` (ferramenta + id do assistente, resultado) e `assistente_permissoes` no registro de atividades (`auditoria.ts`, `atividades.ts`, `docs/auditoria.md`).
- **LGPD**: item `assistentes-ia` no inventário, "Baixar meus dados" inclui `assistentes_de_ia`, termos com seção nova, `VERSAO_TERMOS` = `2026-12-10`, `docs/lgpd.md`.
- **Site**: seção `/ia#conta`, dica na ajuda `/ajuda/ia`, `ENDERECO_MCP_CONTA` em `config.ts`.
- `lote.ts` passou a importar com caminhos relativos `.ts` (para rodar nos testes do Node); nenhuma lógica mudou.

## Critérios de aceite

- [x] Sem token: 401 com `WWW-Authenticate` e metadados apontando o Supabase (testado com `next start`).
- [x] Sessão comum do site (sem `client_id`) recusada; assistente não muda as próprias permissões (403, testado).
- [x] Ferramentas privadas obedecem permissões de ferramenta e empresa; `importar_xml` não guarda sem permissão (testes com fonte falsa).
- [x] Somas iguais aos centavos guardados; achados de divergência sem mudar nada (testes).
- [x] Auditoria e inventário LGPD atualizados; `VERSAO_TERMOS` subiu.
- [x] Lint, 287 testes, tipos e build; prints de `/ia#conta` (computador e iPhone 13) em `/mnt/project-files/telas-site/conector-conta/`.
- [ ] SQL aplicado e OAuth Server ligado no Supabase (Mateus).
- [ ] Teste de ponta a ponta num Claude ou ChatGPT de verdade depois do merge (não dá daqui: a rede da nuvem bloqueia o Supabase e o OAuth ainda está desligado).
