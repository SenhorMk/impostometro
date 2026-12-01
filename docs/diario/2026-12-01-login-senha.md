# T13: login com senha e link que funciona em qualquer aparelho

Data: 01/12/2026. Primeiro teste real em produção (item 9 da lista do lançamento).

## O que aconteceu

O e-mail do Resend chegou rápido, mas ao clicar no link o Mateus voltou para `/entrar` sem login. Registros do Supabase (só leitura): `POST /otp` às 14h18 vindo do Safari do iPhone; `GET /verify` às 14h18 vindo do Opera no Windows, com resposta 303; nenhuma troca de sessão depois; segundo clique às 14h19 com "Email link is invalid or has expired". A conta foi criada e confirmada, sem login. Causa: PKCE só troca o link no navegador que pediu.

Depois, o Mateus pediu login com e-mail e senha ("a pessoa precisa conseguir logar rapidamente").

## Implementação

- `site/src/lib/link-acesso.ts` (+ testes): ler `token_hash`, `?code=` e erros do endereço; limpar o código digitado; regra de senha; mensagem de erro de login que não revela se o e-mail existe.
- `Entrar.tsx`: abas "Já tenho conta" (e-mail e senha) e "Criar conta" (e-mail, senha, repetir, aceite); "Esqueci minha senha"; "Prefiro entrar sem senha"; tela "Confira o seu e-mail" com código de 6 números; Google só se `/auth/v1/settings` disser que está ligado.
- `Conta.tsx`: confirma links com `token_hash`; explica link antigo aberto em outro aparelho; seção "Senha".
- `/conta/senha` (`NovaSenha.tsx`): senha nova pelo link de recuperação, pelo código ou de dentro da conta.
- LGPD: tratamento "Conta" com a senha (só embaralhada no Supabase), política de privacidade e `VERSAO_TERMOS` = `2026-12-01`.
- Passos do painel e modelos de e-mail: [`../login-email.md`](../login-email.md).

## Comandos e resultados

- `npm test`: 139 passaram (5 novos em `link-acesso.test.ts`).
- `npm run lint && npx next typegen && npx tsc --noEmit && npm run build`: ok (`/conta/senha` estática).
- Playwright em 390 e 1366 px (Supabase bloqueado na rede do agente, só a tela): abas, erro de e-mail, erro de senha curta, modo sem senha, `/conta?code=` explica o outro aparelho, `/conta/senha` sem login manda para entrar; sem rolagem lateral, 0 erros de JavaScript. Prints em `telas-site/login/` na pasta do projeto.

## Limitações

- Criar conta, entrar com senha e o código não foram testados contra o Supabase real (a rede do agente não alcança o Supabase). Teste real com o Mateus depois dos passos do painel.
- Até os modelos de e-mail mudarem, o link do e-mail continua só no mesmo navegador e o e-mail não traz o código.

## Resultado em produção (01/12, 12h00)

Mateus fez os 3 ajustes do painel (regra de senha, modelos de e-mail com `token_hash` e código, Redirect URL `/conta/senha`) e o teste: conta criada com senha, e-mail confirmado e sessão aberta. Conferido no banco (só leitura): `email_confirmed_at` e `last_sign_in_at` preenchidos, senha cadastrada.
