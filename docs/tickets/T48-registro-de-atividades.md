# T48 · Registro de atividades (trilha de auditoria)

| Campo | Valor |
|---|---|
| Status | 🟡 Código em PR; SQL 20261201220000 com o Mateus |
| Marco | A |
| Prioridade | P0 (pedido do Mateus em 01/12/2026: "todo o site possa ser mapeado e registrado histórico") |
| Pontos | 3 |
| Depende de | T47 (revisão de segurança), T41 (baixar meus dados) |
| GitHub | PR deste ticket (ver diário) |

## História

Como dono do site, quero um registro de quem fez o quê e quando nas ações importantes, que ninguém consiga apagar, para investigar acessos estranhos e abusos. Como cliente, quero ver a atividade da minha conta para saber se alguém entrou nela.

**Leitura escolhida:** "mapeado e registrado histórico" = trilha de auditoria (segurança), no contexto da revisão de segurança. O mapa do site para o Google (sitemap) já existe, com 68 endereços.

## Critérios de aceite

- [x] Tabela `registro_atividades` só de leitura para a própria pessoa (RLS); gravar, alterar e apagar recusados.
- [x] Registro automático (gatilhos) de login, saída, conta criada, e-mail confirmado, senha, troca de e-mail, pedido de senha nova, termos, empresa, histórico, assinatura e "baixar meus dados".
- [x] Servidor registra importação com conta e bloqueios (limite de pedidos, importação negada, webhook sem token, aviso do Asaas que não confere), sem encher o banco.
- [x] LGPD: IP mascarado, navegador resumido, nada de e-mail/CPF/CNPJ/valores; 6 meses com limpeza diária; apagado com a conta; no "Baixar meus dados"; inventário, política e `VERSAO_TERMOS` atualizados.
- [x] "Atividade da conta" em Minha conta → Acesso e segurança (prints de celular e computador, sem rolagem lateral).
- [x] Mapa das ações e consultas prontas para o Mateus em `docs/auditoria.md`.
- [x] SQL testado em Postgres local (PGlite), inclusive apagar a conta com sessão aberta; testes, lint, tipos e build.
- [ ] SQL `20261201220000_registro_atividades.sql` rodado no SQL Editor (Mateus).
- [ ] Conferir em produção depois do SQL: um login aparece na "Atividade da conta".

## Notas

[`auditoria.md`](../auditoria.md) · [diário](../diario/2026-12-01-t48-registro-atividades.md).
