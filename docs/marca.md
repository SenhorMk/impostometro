# Marca: "Calcula Reforma by mkautobots"

Decisão de 01/12/2026 (ticket [T46](tickets/T46-marca-mkautobots-e-imagens.md)). O Mateus escolheu, entre três direções, a **A · Carimbo mk**.

## O que é a marca

| Parte | O que é | Por quê |
|---|---|---|
| **Selo "mk"** | quadrado de tinta, moldura fina por dentro e "mk" em IBM Plex Mono Bold | é a parte que distingue: aparece na aba do navegador, no ícone do celular, no WhatsApp e nos e-mails |
| **Calcula Reforma** | nome do produto, em Newsreader SemiBold | diz o que o site faz, em linguagem de empresário |
| **by mkautobots** | assinatura em IBM Plex Mono, maiúsculas espaçadas | a dona da marca; o domínio `mkautobots.site` já é do Mateus |

Cores: tinta `#141414`, papel `#faf9f5`, texto suave `#57554f` (as mesmas do site, em `site/src/app/globals.css`). O amarelo de marca-texto (`#fbe88a`) fica para destacar números, não entra no logo.

## Por que "by mkautobots" (em linguagem simples)

"Calcula Reforma" **descreve** o serviço (calcular a reforma). A lei de marcas (Lei 9.279/1996, art. 124, VI) não deixa ninguém ser dono sozinho de um nome só descritivo, então ele é uma marca fraca: é difícil de proteger e alguém pode registrar uma versão com desenho próprio. Juntar o nome com **mkautobots** e com o selo "mk" cria um conjunto que é seu e que se distingue dos outros. É isso que faz a marca ser defensável.

**Mas isso não substitui uma busca no INPI.** O selo ajuda a diferenciar; quem garante a marca é o registro. Passo do Mateus (grátis, uns 15 minutos):

1. Abra a busca de marcas do INPI: <https://busca.inpi.gov.br/pePI/> → "Marca" (entrar como "Continuar sem login" já funciona).
2. Pesquise por **radical**: `mkautobots`, `mk autobots`, `calcula reforma`, `calculareforma`.
3. Olhe as classes que importam para um site de cálculo por assinatura. **Suposição:** classe 42 (software como serviço) e 35 (serviços de escritório/contabilidade); confirme no próprio INPI ou com um advogado.
4. Se não houver nada igual ou parecido nessas classes, o registro de **mkautobots** (nominativa) e do conjunto com o selo (mista) pode ser pedido no próprio site do INPI, pelo e-INPI. Há taxa (com desconto para MEI, ME e pessoa física); confira o valor atual na tabela de retribuições do INPI antes de pagar.

Até o registro sair, usar a marca não é proibido; o registro é o que dá exclusividade no Brasil.

## Arquivos

Todos gerados por código, sem programa de desenho e sem custo: `cd site && npm run marca:gerar` (precisa de `pip install fonttools brotli` e do Playwright, que já existe para os testes de tela).

| Arquivo | Para que serve |
|---|---|
| `site/public/marca/calcula-reforma-mkautobots.svg` | logo horizontal, fundo transparente (documentos, apresentações, site parceiro) |
| `site/public/marca/calcula-reforma-mkautobots-escuro.svg` | logo horizontal em fundo de tinta (redes sociais escuras, vídeo) |
| `site/public/marca/calcula-reforma-mkautobots-email.png` | logo para e-mail (PNG, porque o Gmail não mostra SVG), exibido com 240 px |
| `site/public/marca/selo-mk.svg` / `selo-mk-escuro.svg` | só o selo, para foto de perfil e avatar |
| `site/public/marca/selo-mk-pequeno.svg` | selo sem moldura, para 16 a 48 px |
| `site/public/marca/selo-mk-512.png` | selo em PNG (Google, perfis) |
| `site/src/app/icon.svg`, `favicon.ico`, `apple-icon.png` | ícone da aba e do celular (o Next.js publica sozinho) |
| `site/src/components/marca/desenho.ts` | contorno do "mk" e do nome, usado no site e na imagem do WhatsApp |

No site, use sempre os componentes de `site/src/components/marca/Marca.tsx` (`<Logotipo />` e `<SeloMk />`): o nome fica como texto de verdade (bom para leitores de tela e para o Google) e o selo, em SVG.

Endereços públicos (depois do merge): `https://calculareforma.mkautobots.site/marca/selo-mk-512.png` etc.

## Regras de uso

- Não esticar, girar (exceto o carimbo da ilustração do convite), mudar a cor do selo nem pôr sombra.
- Respiro em volta do logo: pelo menos metade da altura do selo.
- Tamanho mínimo do logo horizontal: 120 px de largura; abaixo disso, use só o selo.
- O aviso "não é do governo" continua no rodapé de todas as páginas (regra 6 do `AGENTS.md`). Nada de "Receita", "gov" ou "Impostômetro" no nome.

## Ilustrações do site

Três ilustrações em SVG, desenhadas no código (`site/src/components/marca/Ilustracoes.tsx`), no estilo "documento fiscal" (traço de tinta, papel, marca-texto; sem gradiente, sombra ou foto de banco):

| Ilustração | Onde | O que mostra |
|---|---|---|
| `IlustracaoImportar` | plano Assinante, na página inicial | notas fiscais (XML) virando o relatório do mês |
| `IlustracaoCarimbo` | convite final da página inicial (a partir de 640 px de largura) | uma nota com a conta aberta e o carimbo "mk" |
| `IlustracaoGuia` | índice dos guias (`/artigos`) | caderno aberto com uma linha grifada |

São decorativas (`aria-hidden`) e não mostram nenhum valor de imposto (regra 3: nenhum número inventado).

## Licenças

| Item | Licença | Observação |
|---|---|---|
| Selo, logo e ilustrações | obra deste projeto; direitos do Mateus (mkautobots) | o repositório só tem licença aberta (MIT) no porte da calculadora (`site/src/motor/`); a marca não entra nessa licença |
| Newsreader (Production Type) | SIL Open Font License 1.1 | a OFL permite usar a fonte em logos e converter as letras em contorno |
| IBM Plex Mono (IBM) | SIL Open Font License 1.1 | idem |
| Fotos ou imagens de banco | nenhuma usada | se um dia entrar foto, anotar aqui a fonte e a licença (ex.: Unsplash ou Pexels, que permitem uso comercial sem atribuição) |
