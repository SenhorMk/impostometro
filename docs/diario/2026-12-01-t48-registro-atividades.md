# 01/12/2026: registro de atividades (T48)

Pedido do Mateus: "preciso que todo o site possa ser MAPEADO E REGISTRADO HISTÓRICO". Leitura: trilha de auditoria (quem fez o quê e quando), continuação da revisão de segurança (T47). Explicação completa em [`../auditoria.md`](../auditoria.md).

## O que foi feito

- SQL `20261201220000_registro_atividades.sql`: tabela, funções `mascarar_ip`, `resumir_navegador` e `registrar_atividade` (com teto diário), gatilhos em `auth.users`, `auth.sessions`, `empresas`, `calculos`, `aceites_termos` e `assinaturas`, `registrar_dados_baixados` registrando, limpeza diária de 6 meses.
- Servidor: `site/src/lib/auditoria.ts` (importação e bloqueios, gravados depois da resposta), ligado em `/api/calcular-lote`, `/api/calcular`, `/api/busca-oficial`, `/api/codigos`, `/api/acesso`, `/api/assinatura` e no webhook.
- Tela: "Atividade da conta" em `/conta/seguranca`; textos em `site/src/lib/atividades.ts`.
- LGPD: item novo em `privacidade.ts`, linha em `lgpd.md`, exportação com `registro_de_atividades`, `VERSAO_TERMOS` 2026-12-03.

## Comandos e resultados

- Antes de escrever, conferido no banco de produção (só leitura): `auth.audit_log_entries` está vazia (o Supabase não guarda mais a auditoria do login no banco), `auth.sessions` tem `ip` e `user_agent`, e o dono do banco pode criar gatilhos em `auth`.
- PGlite com `auth`, `cron` e as tabelas simuladas: 21 tipos de registro conferidos (login com IP `189.40.12.77` → `189.40.12.0/24`; IPv6 → `/48`; empresa alterada só com nomes de campos); apagar a conta com sessão, empresa, cálculo e assinatura funciona e leva os registros junto; SQL rodado duas vezes; outra conta não lê, e `insert`/`update`/`delete`/`registrar_atividade` pela conta logada são recusados.
- `npm test` 163 de 163; lint, `next typegen`, `tsc --noEmit` e build sem erros.
- Prints com dados simulados: `telas-site/t48/celular-atividade.png` (390 px) e `computador-atividade.png` (1366 px), sem rolagem lateral.

## Limitações

- Senha errada não entra no registro do site (o banco não vê); fica nos logs de Auth do Supabase, de curta duração no plano grátis.
- A tela foi testada com dados simulados; falta conferir com conta real depois do SQL.
- Prazo de 6 meses e IP mascarado dependem da opinião do advogado (T40) sobre o art. 15 do Marco Civil.
