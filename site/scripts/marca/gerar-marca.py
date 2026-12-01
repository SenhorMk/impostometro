#!/usr/bin/env python3
"""
Gera os arquivos da marca "Calcula Reforma by mkautobots" (direção A, "carimbo mk").

Por que um script: as letras viram contorno (path) a partir das fontes do próprio site
(Newsreader e IBM Plex Mono, licença SIL OFL), então o SVG fica igual em qualquer
computador, e-mail ou rede social, mesmo sem a fonte instalada.

Como rodar (só quando a marca mudar):
    pip install fonttools brotli
    cd site && npm run marca:gerar      # baixa as fontes, roda este script e gera os PNG/ICO

Saídas: public/marca/*.svg, src/app/icon.svg e src/components/marca/desenho.ts.
Os PNG e o favicon.ico são feitos por scripts/marca/gerar-png.mjs (usa o Playwright).
Passo a passo e regras de uso: docs/marca.md.
"""
import json, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.normpath(os.path.join(AQUI, "..", ".."))
FONTES = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, ".fontes")

TINTA, PAPEL, SUAVE, SUAVE_ESCURO = "#141414", "#faf9f5", "#57554f", "#b9b6ad"

ARQ = {
    "serif600": "fontsource-newsreader/package/files/newsreader-latin-600-normal.woff2",
    "mono600": "fontsource-ibm-plex-mono/package/files/ibm-plex-mono-latin-600-normal.woff2",
    "mono700": "fontsource-ibm-plex-mono/package/files/ibm-plex-mono-latin-700-normal.woff2",
}
_f = {}


def texto(s, nome, tam, x=0.0, y=0.0, espaco=0.0):
    """Contorno do texto `s` com a linha de base em y. Retorna (d, largura)."""
    if nome not in _f:
        _f[nome] = TTFont(os.path.join(FONTES, ARQ[nome]))
    f = _f[nome]
    esc = tam / f["head"].unitsPerEm
    gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
    pen, cx = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip(".")), 0.0
    for ch in s:
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(pen, (esc, 0, 0, -esc, x + cx, y)))
        cx += hmtx[g][0] * esc + espaco * tam
    return pen.getCommands(), cx - espaco * tam


def centro(s, nome, tam, y, largura=64):
    _, w = texto(s, nome, tam)
    return texto(s, nome, tam, x=(largura - w) / 2, y=y)[0]


# Selo (carimbo): quadrado de tinta, moldura fina por dentro e "mk" em IBM Plex Mono.
MK = centro("mk", "mono700", 34, 43)
# Versão para 16 px e 32 px: sem moldura e com "mk" maior, para continuar legível.
MK_PEQUENO = centro("mk", "mono700", 40, 46)


def selo(tinta=TINTA, papel=PAPEL):
    return (f'<rect width="64" height="64" fill="{tinta}"/>'
            f'<rect x="4.5" y="4.5" width="55" height="55" fill="none" stroke="{papel}" stroke-width="2"/>'
            f'<path d="{MK}" fill="{papel}"/>')


def selo_pequeno(tinta=TINTA, papel=PAPEL):
    # Cantos levemente arredondados: além de suavizar em 16 px, deixam pixels transparentes,
    # e o .ico precisa de PNG com transparência (RGBA) para o Next.js aceitar.
    return f'<rect width="64" height="64" rx="4" fill="{tinta}"/><path d="{MK_PEQUENO}" fill="{papel}"/>'


NOME, W_NOME = texto("Calcula Reforma", "serif600", 40, x=80, y=36)
POR, W_POR = texto("BY MKAUTOBOTS", "mono600", 13, x=81, y=58, espaco=0.18)
W_HORIZ = round(80 + max(W_NOME, W_POR) + 2)


def horizontal(tinta=TINTA, papel=PAPEL, suave=SUAVE):
    return selo(tinta, papel) + f'<path d="{NOME}" fill="{tinta}"/><path d="{POR}" fill="{suave}"/>'


def svg(w, h, corpo, titulo, fundo=None):
    bg = f'<rect width="{w}" height="{h}" fill="{fundo}"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
            f'role="img" aria-label="{titulo}"><title>{titulo}</title>{bg}{corpo}</svg>\n')


def salvar(caminho, conteudo):
    caminho = os.path.join(SITE, caminho)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(conteudo)
    print("gerado:", os.path.relpath(caminho, SITE))


NOME_MARCA = "Calcula Reforma by mkautobots"
salvar("public/marca/selo-mk.svg", svg(64, 64, selo(), "mkautobots"))
salvar("public/marca/selo-mk-escuro.svg", svg(64, 64, selo(PAPEL, TINTA), "mkautobots"))
salvar("public/marca/selo-mk-pequeno.svg", svg(64, 64, selo_pequeno(), "mkautobots"))
salvar("public/marca/calcula-reforma-mkautobots.svg", svg(W_HORIZ, 64, horizontal(), NOME_MARCA))
salvar("public/marca/calcula-reforma-mkautobots-escuro.svg",
       svg(W_HORIZ + 32, 96, f'<g transform="translate(16 16)">{horizontal(PAPEL, TINTA, SUAVE_ESCURO)}</g>', NOME_MARCA, fundo=TINTA))
# Ícone do navegador (Next.js usa src/app/icon.svg automaticamente).
salvar("src/app/icon.svg", svg(64, 64, selo(), "mkautobots"))

# Desenho do selo para os componentes React e a imagem de compartilhamento.
salvar("src/components/marca/desenho.ts", f'''// Gerado por scripts/marca/gerar-marca.py. Não edite à mão: rode `npm run marca:gerar`.
// Contorno das letras "mk" (IBM Plex Mono Bold, licença SIL OFL) numa caixa de 64 x 64.
export const SELO_MK = {json.dumps(MK)};

// Marca inteira (selo + "Calcula Reforma" em Newsreader + "BY MKAUTOBOTS"), numa caixa de {W_HORIZ} x 64.
// Usada na imagem de compartilhamento, onde a fonte do site não está disponível.
export const LOGOTIPO = {{
  largura: {W_HORIZ},
  nome: {json.dumps(NOME)},
  por: {json.dumps(POR)},
}};
''')
