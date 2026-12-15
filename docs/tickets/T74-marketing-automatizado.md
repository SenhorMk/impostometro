# T74 · Marketing automatizado: agenda de posts aprovada por PR e publicada pelas APIs oficiais

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL, sem variável na Vercel, sem mudança no site nem no porte. Precisa de 4 segredos no GitHub (lista em [`marketing/README.md`](../../marketing/README.md)). Diário: [`../diario/2026-12-14-t74-marketing-automatizado.md`](../diario/2026-12-14-t74-marketing-automatizado.md) |
| Marco e prioridade | B · P1 (divulgação) |
| Depende de | T30 (divulgação orgânica), T72 (guias conferidos que viram pauta) |
| Responsável | Agente de marketing escreve; Mateus aprova no PR (merge = aprovado) |

Como dono do Calcula Reforma, quero que os posts, carrosséis e roteiros saiam toda semana sem eu montar nada, mas só depois que eu aprovar, para manter a frequência no LinkedIn e no Instagram sem arriscar a conta nem publicar número errado.

## Origem

14/12/2026: depois do post do LinkedIn com 250 mil visualizações, o Mateus pediu "o mkt automatizado, roteiro, post, etc." e uma lista única do que precisa fornecer. Regras dele: R$ 0, só jeitos oficiais (sem robô que viole termos), nada publicado sem aprovação, transparência nos números, LGPD.

## O que foi feito (técnico)

- `marketing/agenda/AAAA-MM-DD-assunto/`: um post por pasta (`post.json`, `linkedin.txt`, `instagram.txt`, `carrossel.json`, `slide-NN.jpg`, `carrossel.pdf`). Primeira semana: 16/12 (carrossel "7 coisas", reaproveitado do T72), 17/12 (CBS 10,4%), 18/12 (CNPJ em 2027).
- `marketing/ferramentas/publicar.mjs` (Node 22, sem dependências): publica o que chegou na hora. LinkedIn: `rest/posts` no perfil pessoal (`w_member_social`), PDF pela Documents API, imagem pela Images API, primeiro comentário por `socialActions`. Instagram: API com login do Instagram (`graph.instagram.com`), carrossel com contêineres e `media_publish`; imagens por link `raw.githubusercontent.com` preso ao commit (repositório público). Idempotência por tag `marketing/publicado/<pasta>/<rede>`. Um post por rede por rodada; atraso > 72 h não sai sozinho. Falha → issue com label `marketing`.
- `marketing/ferramentas/verificar.mjs` + `agenda.mjs`: confere limites das redes (3.000/2.200 caracteres, 30 hashtags, 10 imagens JPEG, PDF), fuso na data e palavras proibidas pelas regras do projeto.
- `marketing/ferramentas/verificar-acessos.mjs`: toda segunda, inspeciona o token do LinkedIn (`introspectToken`, com client id/secret) e testa o do Instagram; abre issue com passo a passo quando faltam ≤ 10 dias ou já venceu.
- `marketing/ferramentas/carrossel.mjs`: gera slides 1080 × 1350 (JPEG) e PDF a partir de `carrossel.json`, na identidade da marca (fontes OFL versionadas em `ferramentas/fontes/`). Acusa texto que estoura o slide.
- `.github/workflows/marketing.yml`: PR → conferir; main a cada 30 min → publicar; segunda 12h UTC → acessos; manual → simulação (confere as chaves sem publicar). Permissões mínimas por job (tags e issues).
- Tarefa agendada do Claude (quinta à tarde, horário de Brasília): escreve a semana seguinte e abre o PR "Marketing: semana de dd/mm".

## Critérios de aceite

- [x] Nada é publicado sem estar na `main` (merge do Mateus) e sem os segredos.
- [x] Só APIs oficiais e gratuitas; nada de automação de tela.
- [x] Chaves só nos segredos do GitHub; nunca impressas (função `limpar`).
- [x] A CI barra post fora dos limites das redes ou com palavra proibida.
- [x] Não publica em dobro (tag) e não despeja posts atrasados (janela de 72 h).
- [x] Aviso por issue antes de o acesso vencer e quando uma publicação falha.
- [x] Primeira semana pronta (3 posts × 2 redes) e 2 roteiros de vídeo.
- [x] Simulação local: `SIMULAR=1 AGORA=... node marketing/ferramentas/publicar.mjs` escolhe o post certo, respeita a janela e pula posts de outra hora.
- [ ] Mateus cria os apps e cadastra os 4 segredos (passo a passo no README).
- [ ] Primeira publicação real conferida no LinkedIn e no Instagram (não testado contra as APIs: sem chaves no ambiente do agente).
- [ ] Revisão do texto pelo Mateus no PR.

## Limitações e suposições

- **Suposição:** o gerador de token do LinkedIn dá token de ~60 dias; refresh token programático é só para parceiros aprovados. Renovação manual a cada ~2 meses, com aviso.
- **Suposição:** a renovação semanal do token do Instagram (`refresh_access_token`) devolve o mesmo token; se devolver outro, o atual segue até vencer e o aviso de segunda pega.
- A versão da API do LinkedIn é a de 2 meses atrás (`LinkedIn-Version`); dá para fixar com `LINKEDIN_VERSAO`.
- Se o repositório virar privado, o Instagram não consegue baixar as imagens pelo link `raw`: aí é preciso servir as imagens pelo site.
- Vídeo (Reels), TikTok, Facebook e página de empresa no LinkedIn ficam fora por enquanto (motivos no README).

## Ajuste de 15/12/2026: Instagram pela Página do Facebook

A Meta mudou o painel: apps novos não oferecem mais a "API com login do Instagram"; só "login unificado" (exige portfólio empresarial, que a Meta bloqueou para a conta do Mateus por restrição de anúncios) e "login do Facebook" (obsoleto, mas funciona). O publicador agora descobre sozinho o tipo de token (`ferramentas/instagram-conta.mjs`): token de Página do Facebook (`graph.facebook.com`, `instagram_business_account` da Página; não vence), token de usuário do Facebook (procura em `me/accounts`) ou token do Instagram (`graph.instagram.com`). O README traz o passo a passo sem portfólio. **Suposição:** o caminho "login do Facebook" segue funcionando enquanto a Meta não desligar; se desligar, o aviso de segunda abre issue.
