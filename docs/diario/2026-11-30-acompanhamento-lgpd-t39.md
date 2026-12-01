# Acompanhamento depois dos merges: memória de classificações na LGPD e reconferência do T39

Data: 30/11/2026. Os PRs #32 e #36 a #40 entraram na `main` pelo PR #43. Aqui ficam os dois acompanhamentos combinados nos PRs #36 e #40.

## 1. Memória de classificações (T35) no inventário LGPD

O PR #32 grava no navegador `calcula-reforma:classificacoes:<CNPJ ou CPF>`: as classificações confirmadas por empresa. A regra 9 do AGENTS.md pede que todo fluxo de dados apareça no inventário.

| Arquivo | Mudança |
|---|---|
| `site/src/lib/privacidade.ts` | tratamento novo "Classificações confirmadas (só no navegador)"; `CHAVES_NAVEGADOR`, `chavesParaExportar` e `chavesParaApagar` |
| `site/src/lib/premissas.ts` | usa o prefixo do inventário, para os dois nunca divergirem |
| `site/src/lib/lgpd-navegador.ts` | "Baixar meus dados" inclui as classificações; `limparNavegadorDaConta()` |
| `site/src/components/Conta.tsx` | ao apagar a conta, limpa neste navegador o aceite e as classificações (estado e cidade ficam: não são da conta) |
| `docs/lgpd.md` | linha nova no registro das operações |

`VERSAO_TERMOS` já está em `2026-11-30` na `main` (subido hoje, sem contas no banco), então não foi subido de novo.

## 2. Reconferência do T39

Feita pelas ferramentas da Vercel e do Supabase, só leitura e só nomes de variáveis. O deploy `dpl_3vvTJDCCbcbtfTwGRX4EWMFMqGje` (commit `88a92b4`) resolveu o achado 1: `/api/acesso` responde `previa`, sem venda. Os SQLs pendentes e o `CONTATO_EMAIL` continuam faltando. As linhas ⏸️ viraram 🟡 (código na `main`, sem validação com conta real).

## Comandos

`npm run lint`, `npx tsc --noEmit`, `npm test` (136 passaram, 0 falharam) e `npm run build`: ok.
