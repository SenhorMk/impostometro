# Login por e-mail: senha, link e código (T13)

Atualizado em 01/12/2026. Como o login funciona e o que precisa estar configurado no painel do Supabase.

## Como a pessoa entra

| Jeito | Quando usar | O que acontece |
|---|---|---|
| **E-mail e senha** (padrão) | quase sempre | "Criar conta" pede e-mail, senha e aceite dos termos. O Supabase manda **uma vez** um e-mail de confirmação (link e código de 6 números). Depois, é só e-mail e senha. |
| **Link ou código por e-mail** | quem não quer senha | "Prefiro entrar sem senha". Se for a primeira vez, a conta é criada na hora. |
| **Esqueci minha senha** | perdeu a senha | Manda link e código; a pessoa cria a senha nova em `/conta/senha`. |
| **Google** | se estiver ligado no Supabase | O botão só aparece quando o provedor Google está ativo (o site pergunta ao Supabase). |

Depois de entrar, o site **mantém o login no aparelho** (sessão renovada sozinha). Ninguém precisa abrir o e-mail toda vez.

Na conta, "Criar ou trocar a senha" serve para quem entrou por link ou Google e quer passar a usar senha.

## Conta criada pelo link não tem senha (01/12/2026)

Quem cria a conta pelo link do e-mail (ou pelo Google) não tem senha. Se tentar entrar com uma, recebe erro. O site explica isso em quatro lugares, sem revelar se o e-mail tem conta:

- a mensagem de erro de e-mail e senha (`ERRO_SENHA` em `link-acesso.ts`), com botões "Entrar pelo link" e "Criar uma senha";
- uma nota curta embaixo do campo de senha e o texto de "Esqueci minha senha (ou ainda não tenho uma)";
- uma pergunta nas dúvidas da página inicial;
- na conta, "Você ainda não tem senha" em Acesso e segurança e um passo em "O que falta". Isso usa a função `minha_conta_tem_senha()` (SQL `20261201230000`), que só responde sim ou não sobre a própria conta. Sem o SQL, aparece o texto genérico.

## O problema de 01/12/2026 e a correção

O primeiro teste real: o link foi **pedido no iPhone** e **aberto no computador**. O login usa PKCE: o navegador que pede o link guarda uma chave secreta, e só ele consegue trocar o link pela sessão. No outro navegador, o site voltava "sem login", sem explicar. Os registros do Supabase mostram o pedido (`/otp`, Safari do iPhone), a confirmação (`/verify`, Opera no Windows) e nenhuma troca de sessão depois.

Correção:

1. Toda tela de "confira o seu e-mail" aceita o **código de 6 números**, que entra no aparelho em que a pessoa está.
2. Os modelos de e-mail abaixo usam **`token_hash`** no link. O site confirma com `verifyOtp`, que funciona em **qualquer aparelho**.
3. Se ainda chegar um link antigo (`?code=`) em outro navegador, a conta explica o que fazer em vez de só dizer "não está logado".

Código: `site/src/lib/link-acesso.ts` (regras, testadas), `site/src/components/Entrar.tsx`, `Conta.tsx`, `NovaSenha.tsx`.

## Segurança e LGPD

- Senha: mínimo de 8 caracteres, com letras e números, sem as mais comuns e sem o próprio e-mail (`problemaDaSenha`). A mesma regra precisa estar no painel (passo 1), porque é o Supabase que garante de verdade.
- A senha vai direto para o Supabase, que guarda só um código embaralhado (bcrypt). O site nunca a vê no servidor nem a grava em lugar nenhum.
- Mensagens **não revelam se um e-mail tem conta**: senha errada, conta inexistente e e-mail não confirmado dão a mesma frase; "esqueci minha senha" e "criar conta" respondem igual para e-mail com ou sem conta.
- Tentativas repetidas: limites do Supabase (Authentication → Rate Limits). A tela mostra "Muitas tentativas seguidas" quando o limite bate.
- Política de privacidade atualizada (tratamento "Conta") e `VERSAO_TERMOS` = `2026-12-01`.

## Passos no painel do Supabase (Mateus)

Projeto **impostometro** → **Authentication**.

### 1. Senha (Sign In / Providers → Email)

- **Enable Email provider**: ligado (já está).
- **Confirm email**: ligado.
- **Secure email change**: ligado.
- **Minimum password length**: `8`.
- **Password requirements**: `Letters and digits`.
- **Email OTP Length**: `6`. **Email OTP Expiration**: `3600` (1 hora).
- Salvar.

### 2. Modelos de e-mail (Emails → Templates)

Troque o corpo de cada modelo pelo texto abaixo (o assunto pode ser o sugerido). `{{ .SiteURL }}` é o Site URL configurado em URL Configuration.

Desde o T46 (01/12/2026) cada modelo começa com o logo "Calcula Reforma by mkautobots" (PNG em `site/public/marca/`, porque o Gmail não mostra SVG) e termina com a assinatura da marca. O logo só aparece depois que o PR do T46 estiver no ar.

**Confirm signup** · assunto: `Confirme seu e-mail no Calcula Reforma`

```html
<p><img src="{{ .SiteURL }}/marca/calcula-reforma-mkautobots-email.png" width="240" alt="Calcula Reforma by mkautobots" style="display:block;border:0;height:auto"></p>
<h2>Confirme seu e-mail</h2>
<p>Falta só um passo para criar sua conta no Calcula Reforma.</p>
<p><a href="{{ .SiteURL }}/conta?token_hash={{ .TokenHash }}&type=email">Confirmar meu e-mail</a></p>
<p>Ou digite este código no site: <strong style="font-size:20px;letter-spacing:4px">{{ .Token }}</strong></p>
<p>O link e o código valem por 1 hora. Se não foi você, ignore este e-mail.</p>
<p style="color:#57554f;font-size:12px">Calcula Reforma by mkautobots · site independente, não é do governo.</p>
```

**Magic Link** · assunto: `Seu acesso ao Calcula Reforma`

```html
<p><img src="{{ .SiteURL }}/marca/calcula-reforma-mkautobots-email.png" width="240" alt="Calcula Reforma by mkautobots" style="display:block;border:0;height:auto"></p>
<h2>Seu acesso</h2>
<p><a href="{{ .SiteURL }}/conta?token_hash={{ .TokenHash }}&type=email">Entrar no Calcula Reforma</a></p>
<p>Ou digite este código no site: <strong style="font-size:20px;letter-spacing:4px">{{ .Token }}</strong></p>
<p>O link e o código valem por 1 hora e funcionam uma vez. Se não foi você, ignore este e-mail.</p>
<p style="color:#57554f;font-size:12px">Calcula Reforma by mkautobots · site independente, não é do governo.</p>
```

**Reset Password** · assunto: `Crie uma senha nova no Calcula Reforma`

```html
<p><img src="{{ .SiteURL }}/marca/calcula-reforma-mkautobots-email.png" width="240" alt="Calcula Reforma by mkautobots" style="display:block;border:0;height:auto"></p>
<h2>Senha nova</h2>
<p><a href="{{ .SiteURL }}/conta/senha?token_hash={{ .TokenHash }}&type=recovery">Criar uma senha nova</a></p>
<p>Ou digite este código no site: <strong style="font-size:20px;letter-spacing:4px">{{ .Token }}</strong></p>
<p>O link e o código valem por 1 hora. Se não foi você, ignore este e-mail: sua senha continua a mesma.</p>
<p style="color:#57554f;font-size:12px">Calcula Reforma by mkautobots · site independente, não é do governo.</p>
```

**Change Email Address** · assunto: `Confirme a troca de e-mail no Calcula Reforma` (T45, área da conta)

```html
<p><img src="{{ .SiteURL }}/marca/calcula-reforma-mkautobots-email.png" width="240" alt="Calcula Reforma by mkautobots" style="display:block;border:0;height:auto"></p>
<h2>Troca de e-mail</h2>
<p>Pediram para trocar o e-mail da sua conta de {{ .Email }} para {{ .NewEmail }}.</p>
<p><a href="{{ .SiteURL }}/conta/seguranca?token_hash={{ .TokenHash }}&type=email_change">Confirmar a troca</a></p>
<p>Com "Secure email change" ligado, chega um e-mail destes no endereço atual e outro no novo: a troca só vale depois dos dois. O link vale por 1 hora. Se não foi você, não clique e troque a sua senha.</p>
<p style="color:#57554f;font-size:12px">Calcula Reforma by mkautobots · site independente, não é do governo.</p>
```

### 3. Endereços de retorno (URL Configuration → Redirect URLs)

Acrescentar `https://calculareforma.mkautobots.site/conta/senha` e `https://calculareforma.mkautobots.site/conta/seguranca` (os de `/conta` já estão).

### Conferir

1. No **celular**, "Criar conta" com um e-mail de teste e uma senha → abra o e-mail no **computador** e clique em "Confirmar" → deve entrar.
2. Saia e entre de novo com e-mail e senha.
3. "Esqueci minha senha" → digite o código do e-mail → crie a senha nova → entre com ela.
4. Apague a conta de teste em Minha conta.
