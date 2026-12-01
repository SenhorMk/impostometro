# T45 · Área da conta completa: tudo o que é do assinante num lugar só

| Campo | Valor |
|---|---|
| Status | 🟡 Na main (PR #48, 01/12); modelo de e-mail e Redirect URL feitos no Supabase (01/12); teste da troca com conta real pendente |
| Marco | B |
| Prioridade | P1 (UI/UX da conta, pedido do Mateus em 01/12/2026) |
| Pontos | 5 |
| Depende de | T13 (login), T14 (assinatura), T15 (empresa), T18/T43 (histórico), T41 (direitos do titular) |
| GitHub | PR deste ticket (ver diário) |

## História

Como assinante, quero uma área da conta organizada, com menu, onde eu ache sozinho a minha empresa, o plano e as cobranças, o histórico, a senha, o e-mail e os meus dados, para gerenciar tudo sem escrever para ninguém.

## Critérios de aceite

- [x] Menu fixo com as seções: Visão geral, Empresa, Assinatura e cobranças, Histórico, Acesso e segurança, Privacidade e dados. No computador fica na lateral; no celular é uma faixa que rola e mostra a seção aberta.
- [x] Cada seção tem endereço próprio (`/conta`, `/conta/empresa`, `/conta/assinatura`, `/conta/historico`, `/conta/seguranca`, `/conta/privacidade`), que funciona para voltar e compartilhar com o contador.
- [x] Login, link do e-mail (token_hash) e aceite dos termos resolvidos uma vez, na moldura, para todas as seções.
- [x] Visão geral: plano, empresa e histórico num relance; "O que falta" mostra só os passos pendentes; atalhos para simular e importar.
- [x] Cobranças: lista lida do Asaas na hora (`GET /api/assinatura`), com situação em português e link da fatura ou do comprovante só se for HTTPS do Asaas. Nada guardado no site.
- [x] Trocar o e-mail sozinho, confirmado nos dois endereços (Secure email change); a mensagem de erro não revela se o e-mail já tem conta.
- [x] Formas de entrar (e-mail, Google), data de criação e último acesso; sair deste aparelho e de todos os aparelhos (com aviso de que os outros fecham em até 1 hora).
- [x] Privacidade: termos aceitos (cada versão e data), baixar meus dados, o que fica só neste navegador (com botão para limpar) e apagar a conta.
- [x] Cabeçalho mostra "Minha conta" (ou "Conta" no celular) quando a pessoa está logada.
- [x] LGPD: inventário (`privacidade.ts`), `docs/lgpd.md` e `VERSAO_TERMOS` (2026-12-02) atualizados.
- [x] Lint, testes (141), tipos e build; prints de celular (390 px) e computador (1366 px) sem rolagem lateral.
- [x] Modelo "Change Email Address" e Redirect URL `/conta/seguranca` configurados no Supabase (Mateus, 01/12).
- [ ] Troca de e-mail testada com conta real.
- [ ] Cobranças conferidas no sandbox do Asaas.

## Fora do escopo

- Preferências de notificação: o site ainda não manda e-mail nenhum além dos de login. Quando houver avisos (T28), a escolha entra em Acesso e segurança ou numa seção nova.
- Lista de aparelhos conectados: o Supabase não mostra isso com a chave do navegador. "Sair de todos" cobre o caso de perda do aparelho.
- Ligar uma conta Google a uma conta com e-mail: exige "manual linking" no Supabase; fica para depois.
- Nome da pessoa: não é necessário para nenhuma finalidade (minimização, LGPD art. 6º, III).

## Como ficou

- `site/src/app/conta/(painel)/`: grupo de rotas com `layout.tsx` (moldura) e uma `page.tsx` por seção. `/conta/senha` fica fora porque atende quem esqueceu a senha sem estar logado.
- `site/src/components/conta/PainelConta.tsx`: menu (`SECOES`), contexto `useConta()`, login/link/aceite, `TituloSecao` e `Bloco`.
- `VisaoGeral.tsx`, `EmpresaPagina.tsx` + `EmpresaConta.tsx`, `AssinaturaPagina.tsx` + `AssinaturaConta.tsx` + `Cobrancas.tsx`, `Seguranca.tsx`, `PrivacidadeConta.tsx` + `MeusDados.tsx` + `ApagarConta.tsx`.
- `site/src/lib/assinatura.ts`: `cobrancasParaTela` (testada); `site/src/lib/asaas.ts`: `listarCobrancasDoCliente` (por cliente, porque assinatura cancelada some da API).
- `site/src/lib/privacidade.ts`: `CHAVES_NAVEGADOR` (usada na conta e no "Baixar meus dados").
- `site/src/components/LinkConta.tsx` no cabeçalho.
