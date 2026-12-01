# T46 · Marca "Calcula Reforma by mkautobots" e imagens do site

| Campo | Valor |
|---|---|
| Status | 🟡 Na main (PR #49); busca no INPI e modelos de e-mail com o Mateus |
| Marco | A (divulgar a calculadora grátis) |
| Prioridade | P1 gratuito |
| Pontos | 2 |
| Depende de | T04 (nome), T33 (identidade visual), T13 (modelos de e-mail) |
| GitHub | [PR #49](https://github.com/SenhorMk/impostometro/pull/49) |

## História

Como dono do produto, quero uma logo melhor que leve o selo da mkautobots, para usar o domínio que já tenho (`calculareforma.mkautobots.site`), não depender de ninguém que registre "Calcula Reforma" e começar o marketing com uma marca reconhecível.

## Critérios de aceite

- [x] Procurar uma identidade mkautobots existente (repositório, Drive, arquivos do projeto): não havia; no Drive só logos de outro projeto
- [x] Três direções em SVG, no claro, no escuro e em tamanho de favicon (`telas-site/marca/propostas-logo.png`); Mateus escolheu a A · Carimbo mk
- [x] Logo no cabeçalho e no rodapé de todas as páginas, com o nome como texto de verdade
- [x] Favicon (`.ico` e `.svg`), ícone do iPhone e imagem de compartilhamento (WhatsApp, LinkedIn) com a marca
- [x] Google: `Organization` "mkautobots" com logo nos dados estruturados; `siteName` com o nome completo
- [x] Modelos de e-mail do Supabase com o logo (PNG) e a assinatura da marca ([`../login-email.md`](../login-email.md))
- [x] Descrição da cobrança no Asaas e cabeçalho do relatório com o nome completo
- [x] Três ilustrações de custo zero, desenhadas em SVG no código; licenças anotadas ([`../marca.md`](../marca.md))
- [x] Arquivos da marca gerados por script reproduzível (`npm run marca:gerar`)
- [x] Lint, tipos, testes e build; telas no celular (360 e 390 px) e no computador sem rolagem lateral
- [ ] Busca de marca no INPI por "mkautobots" e "calcula reforma" (Mateus, grátis)
- [ ] Colar os modelos de e-mail novos no Supabase depois do merge (Mateus)
- [ ] Revisão visual do Mateus no ar

## Fora do escopo

- Registro da marca no INPI (tem taxa; decisão do Mateus depois da busca).
- Fotos de banco de imagens: o estilo "documento fiscal" pede traço, não foto.
