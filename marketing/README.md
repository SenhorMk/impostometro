# Marketing automatizado (T74)

Este é o "piloto automático" do marketing do Calcula Reforma. Ele faz três coisas:

1. **Escreve** os posts da semana (texto do LinkedIn, legenda do Instagram, carrossel em imagem e PDF) e os roteiros de vídeo curto. Quem escreve é um agente (Claude), toda quinta-feira, e abre um pull request com a semana seguinte.
2. **Espera você aprovar.** Nada sai sem o seu merge. O pull request mostra cada texto e cada imagem; se não gostar de algo, comente no PR ou apague a pasta do post.
3. **Publica na hora marcada**, sozinho, pelo GitHub Actions (grátis em repositório público), usando só as APIs oficiais do LinkedIn e do Instagram. Nada de robô clicando na tela, que é o que faz as redes bloquearem contas.

Custo: R$ 0. GitHub Actions é grátis em repositório público, e as duas APIs são grátis.

## Como funciona, passo a passo

```
quinta, ~13h30   agente escreve a semana seguinte → abre PR "Marketing: semana de dd/mm"
                 a CI confere os posts (tamanho, imagens, palavras proibidas)
você             olha o PR e faz o merge (= aprovado)
a cada 30 min    .github/workflows/marketing.yml roda marketing/ferramentas/publicar.mjs
                 publica o que chegou na hora e marca com a tag marketing/publicado/<post>/<rede>
toda segunda     confere se os acessos das redes ainda valem; se faltar ≤ 10 dias, abre issue
```

- **Um post por rede a cada rodada.** Se dois posts estiverem atrasados, saem com 30 minutos de diferença.
- **Post com mais de 3 dias de atraso não sai sozinho** (por exemplo, se o merge demorar). Basta mudar a data no `post.json`.
- **Se algo falhar**, abre uma issue no GitHub com o erro (o GitHub manda e-mail). As chaves nunca aparecem no log nem na issue.
- **Para pausar tudo:** GitHub → repositório → **Settings** → **Secrets and variables** → **Actions** → aba **Variables** → **New repository variable** → Name `MARKETING_PAUSADO`, Value `sim` → **Add variable**. Para voltar, apague a variável.

## O que o Mateus precisa fornecer (uma vez só)

São 4 partes. Leva uns 30 minutos no total. Faça no computador.

### Parte 1. Instagram como conta profissional (pule se já for)

A API do Instagram só publica em conta **profissional** (Criador de conteúdo ou Empresa). É grátis e não precisa de página do Facebook.

1. No celular, abra o Instagram na conta que vai receber os posts.
2. Toque na sua foto (canto inferior direito) → **☰** (canto superior direito) → **Configurações e atividade**.
3. Role até **Para profissionais** → **Tipo de conta e ferramentas** → **Mudar para conta profissional**.
4. Escolha a categoria (por exemplo, "Serviços financeiros" ou "Software") → **Criador de conteúdo** ou **Empresa** → **Concluir**.

### Parte 2. Token do Instagram pela Meta (sem portfólio empresarial)

Em dezembro de 2026 a Meta mudou o painel: apps novos só mostram "login unificado" (exige portfólio empresarial, e a Meta pode bloquear a criação de portfólio para contas com restrição de anúncios) e "login do Facebook" (marcado como obsoleto, mas funciona e não exige portfólio). Usamos o **login do Facebook**, que pede uma **Página do Facebook** ligada ao Instagram da marca. Vantagem: o token da Página **não vence**, então não há renovação. O robô descobre sozinho a conta e o endereço pelo token (`ferramentas/instagram-conta.mjs`).

**A. Página do Facebook da marca (grátis, 3 minutos)**
1. Abra https://www.facebook.com/pages/create → **Nome da Página:** `Calcula Reforma` → **Categoria:** "Software" → **Criar Página** → pule as etapas opcionais.
2. Ligue o Instagram: na Página, **Configurações** → **Contas vinculadas** (ou "Instagram") → **Conectar conta** → entre na conta da marca → **Confirmar**.

**B. App da Meta (no seu Facebook pessoal)**
3. https://developers.facebook.com → **Meus apps** → **Criar app** → nome `Calcula Reforma Publicador` → caso de uso **Gerenciar mensagens e conteúdo no Instagram** → **Ainda não quero conectar um portfólio** → **Criar app**. (Se já criou, só abra o app.)
4. **Casos de uso** → **Personalizar** ao lado do Instagram → **Configuração da API com login do Facebook** → na seção **1. Adicionar permissões obrigatórias**, clique em **Adicionar** ao lado de cada permissão (`instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `business_management` se aparecer).

**C. Gerar o token que não vence (Explorador da Graph API)**
5. Abra https://developers.facebook.com/tools/explorer → à direita, em **App da Meta**, escolha `Calcula Reforma Publicador`.
6. Em **Usuário ou Página**, deixe **Token do usuário**. Em **Permissões**, adicione `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement` → **Generate Access Token** → na janela, escolha a Página **Calcula Reforma** e a conta do Instagram da marca → **Continuar/Salvar**.
7. Clique no **i** azul ao lado do token → **Abrir na Ferramenta de Token de Acesso** → no fim da página, **Estender token de acesso** → digite a senha se pedir → **copie o token novo** (de longa duração).
8. Volte ao Explorador, **cole esse token** no campo **Token de acesso**, troque o campo de consulta por `me/accounts` e clique em **Enviar**.
9. Na resposta, ache a Página "Calcula Reforma" e copie o valor de `access_token` dela (sem as aspas). **Esse é o `INSTAGRAM_TOKEN`** (token da Página, não vence).

O app fica em "modo de desenvolvimento". Isso basta para publicar na sua própria conta; não precisa de revisão da Meta.

### Parte 3. App do LinkedIn (publica no seu perfil pessoal, onde o post deu 250 mil views)

O LinkedIn exige que todo app esteja ligado a uma **Página** de empresa. Se você ainda não tem a página do Calcula Reforma:

- linkedin.com → ícone **Para empresas** (canto superior direito) → **Criar uma Página da empresa +** → **Empresa** → nome `Calcula Reforma`, URL `calcula-reforma`, site `https://calculareforma.mkautobots.site`, setor "Desenvolvimento de software", tamanho "0-1 funcionários", tipo "Empresa privada", logo: `selo-mk-512.png` (está na pasta de arquivos do projeto, em `telas-site/marca/`) → marque a confirmação → **Criar página**.

Depois:

1. Abra https://www.linkedin.com/developers/apps e clique em **Create app**.
2. **App name:** `Calcula Reforma Publicador`. **LinkedIn Page:** digite `Calcula Reforma` e escolha a sua página. **Privacy policy URL:** `https://calculareforma.mkautobots.site/privacidade`. **App logo:** o mesmo `selo-mk-512.png`. Marque **I have read and agree to these terms** → **Create app**.
3. Aba **Products**: ao lado de **Share on LinkedIn**, clique em **Request access** → marque o aceite → **Request access**. Faça o mesmo em **Sign In with LinkedIn using OpenID Connect**. As duas liberam na hora.
4. Aba **Auth**: copie o **Client ID** (é o `LINKEDIN_CLIENT_ID`) e, em **Primary Client Secret**, clique no olho e copie (é o `LINKEDIN_CLIENT_SECRET`).
5. Abra https://www.linkedin.com/developers/tools/oauth/token-generator → **Select an app**: `Calcula Reforma Publicador` → marque **openid**, **profile** e **w_member_social** → **Request access token** → na janela do LinkedIn, **Allow** → **Copy access token**. Esse é o `LINKEDIN_TOKEN`.

### Parte 4. Guardar as 4 chaves no GitHub (é aqui que elas ficam, nunca no chat nem no código)

1. Abra https://github.com/SenhorMk/impostometro/settings/secrets/actions
2. Clique em **New repository secret**, preencha **Name** e **Secret** e clique em **Add secret**. Repita para cada uma:

| Name | Secret (o que colar) |
|---|---|
| `LINKEDIN_TOKEN` | o token da Parte 3, passo 5 |
| `LINKEDIN_CLIENT_ID` | o Client ID da Parte 3, passo 4 |
| `LINKEDIN_CLIENT_SECRET` | o Primary Client Secret da Parte 3, passo 4 |
| `INSTAGRAM_TOKEN` | o token da Página, da Parte 2, passo 9 |

Pronto. Me avise no chat ("coloquei as chaves") e eu rodo um teste em modo simulação antes do primeiro post de verdade.

### De quanto em quanto tempo renovar

O token do LinkedIn dura cerca de **60 dias** (o da Página do Facebook não vence). O LinkedIn só dá renovação automática para parceiros aprovados do programa de marketing, então é manual: 2 minutos. Toda segunda o robô confere e, quando faltar 10 dias ou menos, abre uma issue no GitHub com o passo a passo (o GitHub manda e-mail para você). O texto da issue está em `ferramentas/avisos.mjs`.

## Como é um post na agenda

Cada post é uma pasta em `agenda/AAAA-MM-DD-assunto/`:

| Arquivo | Para quê |
|---|---|
| `post.json` | título, data e hora (`publicarEm`, com `-03:00`), redes e arquivos |
| `linkedin.txt` | texto do post do LinkedIn (até 3.000 caracteres) |
| `instagram.txt` | legenda do Instagram (até 2.200 caracteres e 30 hashtags) |
| `carrossel.json` | o conteúdo do carrossel, slide por slide (quando houver) |
| `slide-01.jpg`… | imagens 1080 × 1350 para o Instagram (só JPEG, até 10) |
| `carrossel.pdf` | as mesmas páginas em PDF, para o carrossel do LinkedIn |

Exemplo de `post.json`:

```json
{
  "titulo": "A CBS de 2027 já tem número: 10,4%",
  "publicarEm": "2026-12-17T08:30:00-03:00",
  "redes": {
    "linkedin": {
      "texto": "linkedin.txt",
      "documento": "carrossel.pdf",
      "tituloDocumento": "CBS 2027: de onde vem o 10,4%",
      "primeiroComentario": "Link: https://calculareforma.mkautobots.site/?utm_source=linkedin"
    },
    "instagram": {
      "publicarEm": "2026-12-17T12:00:00-03:00",
      "legenda": "instagram.txt",
      "imagens": ["slide-01.jpg", "slide-02.jpg"]
    }
  }
}
```

No LinkedIn, o link vai no **primeiro comentário** (o post com link no corpo costuma alcançar menos gente). No LinkedIn também dá para usar `"imagem": "arquivo.jpg"` no lugar de `documento`, ou nenhum dos dois (só texto). O Instagram não aceita post só de texto.

## Comandos (para agentes)

```bash
node marketing/ferramentas/verificar.mjs                       # confere a agenda e mostra as datas
node marketing/ferramentas/carrossel.mjs marketing/agenda/<pasta>   # gera slide-NN.jpg + carrossel.pdf do carrossel.json (precisa de Playwright)
SIMULAR=1 AGORA=2026-12-16T09:00:00-03:00 node marketing/ferramentas/publicar.mjs   # mostra o que sairia nessa hora, sem publicar
```

Teste pelo GitHub sem publicar: **Actions** → **Marketing** → **Run workflow** → deixe **Só mostrar o que seria publicado** marcado → **Run workflow**.

## Regras de conteúdo (o agente segue; a CI barra parte delas)

- **Número só com fonte.** Valor de imposto vem da calculadora (porte) ou da norma citada. Nada de "economize", "garantido", "multa", "toda pessoa física", "abrir empresa", "Impostômetro", "site oficial". A lista que a CI barra está em `ferramentas/agenda.mjs` (`PROIBIDAS`).
- "Obrigado" só com a condição junto. Conteúdo para pessoa física termina com "converse com um contador sobre MEI ou Simples".
- Todo carrossel termina com o aviso "Não é conselho tributário: confirme com seu contador. O site não é do governo."
- Tom: "fui eu que fiz", útil antes de vender, sem exagero. Público: contadores e pessoas que vão precisar de CNPJ/nota em 2027.
- Nada de dado pessoal de cliente ou de quem comentou (LGPD). Print de comentário só com o nome apagado e com permissão.
- Fontes boas para pauta: `site/src/dados/conteudo.ts` (guias já conferidos), `site/src/dados/aliquotas.json`, `docs/decisoes.md`, perguntas dos comentários do LinkedIn.

## O que fica de fora (por enquanto)

- **Vídeo:** os roteiros ficam em `roteiros/`; você grava. Quando houver vídeo pronto, dá para incluir Reels no robô (a API aceita).
- **TikTok:** a API oficial só publica em modo privado até o app passar por auditoria do TikTok; fica para depois.
- **Página de empresa no LinkedIn:** publicar na página pede a aprovação da "Community Management API" do LinkedIn. O robô publica no seu perfil pessoal, que é onde o alcance está.
- **Facebook:** dá para incluir depois com o mesmo app da Meta, se você quiser.

## Fontes oficiais (conferidas em 14/12/2026)

- Instagram, publicação de conteúdo: https://developers.facebook.com/docs/instagram-platform/content-publishing/ (JPEG, carrossel até 10, imagem por link público, limite de posts por 24 h)
- Instagram com login do Instagram, sem página do Facebook: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login
- LinkedIn, Share on LinkedIn (`w_member_social`, self-serve): https://developer.linkedin.com/documents/share-api
- LinkedIn, Documents API (PDF até 100 MB e 300 páginas, dono pode ser pessoa): https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/documents-api
- LinkedIn, gerador de token e duração: https://learn.microsoft.com/en-gb/linkedin/shared/authentication/developer-portal-tools e https://learn.microsoft.com/en-us/linkedin/shared/authentication/programmatic-refresh-tokens

As fontes das letras (IBM Plex e Newsreader) estão em `ferramentas/fontes/` sob a licença SIL Open Font License 1.1 (arquivos `LICENCA-OFL-*.txt`).
