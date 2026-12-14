// Gera um carrossel na identidade do Calcula Reforma a partir de um carrossel.json:
//   node marketing/ferramentas/carrossel.mjs marketing/agenda/<pasta>
// Saída na mesma pasta: slide-01.jpg, slide-02.jpg... (1080 × 1350, JPEG, para o Instagram)
// e carrossel.pdf (as mesmas páginas, para o LinkedIn).
//
// Precisa do Playwright com Chromium (já vem no ambiente dos agentes na nuvem).
// Não roda na CI: as imagens geradas vão no pull request, para o Mateus ver antes de aprovar.
//
// carrossel.json:
// { "slides": [
//   { "tipo": "capa",  "kicker": "...", "titulo": "Texto com <mark>destaque</mark>", "subtitulo": "..." },
//   { "tipo": "texto", "rotulo": "...", "titulo": "...", "texto": "pode ter <b>negrito</b>", "fonte": "LC 214/2025, art. 26" },
//   { "tipo": "lista", "titulo": "...", "itens": ["...", "..."], "fonte": "..." },
//   { "tipo": "cta",   "titulo": "...", "texto": "...", "chips": ["Grátis", "Sem cadastro"] }
// ] }
// Tags aceitas nos textos: <b>, <mark>, <em>, <br>. O resto é escapado.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const AQUI = dirname(fileURLToPath(import.meta.url));
const pasta = resolve(process.argv[2] ?? "");
if (!existsSync(join(pasta, "carrossel.json"))) {
  console.error("Uso: node marketing/ferramentas/carrossel.mjs marketing/agenda/<pasta>  (a pasta precisa ter carrossel.json)");
  process.exit(1);
}
const { slides } = JSON.parse(readFileSync(join(pasta, "carrossel.json"), "utf8"));
const URL_SITE = "calculareforma.mkautobots.site";

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/&lt;(\/?)(b|mark|em|br)&gt;/g, "<$1$2>");

const selo = readFileSync(join(AQUI, "selo-mk.svg"), "utf8");
const seloEscuro = readFileSync(join(AQUI, "selo-mk-escuro.svg"), "utf8");
const marca = (escuro) => `<div class="marca">${escuro ? seloEscuro : selo}<span>Calcula Reforma <i>by mkautobots</i></span></div>`;
const total = slides.length;
const rodape = (i, escuro) =>
  `<div class="rodape"><span class="pg">${i + 1}/${total}</span>${i + 1 < total ? `<span class="arraste">Arraste <b>→</b></span>` : `<span class="aviso${escuro ? " claro" : ""}">Não é conselho tributário: confirme com seu contador. O site não é do governo.</span>`}</div>`;

function slide(s, i) {
  switch (s.tipo) {
    case "capa":
      return `<section class="s escuro capa"><div class="topo">${marca(true)}<span class="tag">Reforma tributária · 2027</span></div>
        <div class="meio">${s.kicker ? `<p class="kicker">${esc(s.kicker)}</p>` : ""}<h1>${esc(s.titulo)}</h1>${s.subtitulo ? `<p class="sub">${esc(s.subtitulo)}</p>` : ""}</div>${rodape(i, true)}</section>`;
    case "texto":
      return `<section class="s"><div class="topo">${marca(false)}<span class="num">${String(i).padStart(2, "0")}</span></div>
        ${s.rotulo ? `<p class="rot">${esc(s.rotulo)}</p>` : ""}<h2>${esc(s.titulo)}</h2>
        <div class="caixa"><p class="txt">${esc(s.texto)}</p>${s.fonte ? `<p class="fonte">Fonte: ${esc(s.fonte)}</p>` : ""}</div>${rodape(i, false)}</section>`;
    case "lista":
      return `<section class="s"><div class="topo">${marca(false)}<span class="num">${String(i).padStart(2, "0")}</span></div>
        <h2>${esc(s.titulo)}</h2><ul>${s.itens.map((t, k) => `<li><span class="n">${String(k + 1).padStart(2, "0")}</span><span>${esc(t)}</span></li>`).join("")}</ul>
        ${s.fonte ? `<p class="fonte">Fonte: ${esc(s.fonte)}</p>` : ""}${rodape(i, false)}</section>`;
    case "cta":
      return `<section class="s escuro cta"><div class="topo">${marca(true)}<span class="tag">Grátis</span></div>
        <div class="meio"><h2>${esc(s.titulo)}</h2>${s.texto ? `<p class="sub">${esc(s.texto)}</p>` : ""}<div class="url">${URL_SITE}</div>
        ${s.chips ? `<p class="chips">${s.chips.map((c) => `<span>${esc(c)}</span>`).join("")}</p>` : ""}</div>${rodape(i, true)}</section>`;
    default:
      throw new Error(`slide ${i + 1}: tipo "${s.tipo}" desconhecido (use capa, texto, lista ou cta)`);
  }
}

const fonte = (familia, arquivo, peso, estilo = "normal") =>
  `@font-face{font-family:'${familia}';src:url('${pathToFileURL(join(AQUI, "fontes", arquivo)).href}') format('woff2');font-weight:${peso};font-style:${estilo}}`;

const css = `
${fonte("IBM Plex Sans", "ibm-plex-sans-latin-400-normal.woff2", 400)}${fonte("IBM Plex Sans", "ibm-plex-sans-latin-500-normal.woff2", 500)}
${fonte("IBM Plex Sans", "ibm-plex-sans-latin-600-normal.woff2", 600)}${fonte("IBM Plex Sans", "ibm-plex-sans-latin-400-italic.woff2", 400, "italic")}
${fonte("IBM Plex Mono", "ibm-plex-mono-latin-400-normal.woff2", 400)}${fonte("IBM Plex Mono", "ibm-plex-mono-latin-600-normal.woff2", 600)}
${fonte("Newsreader", "newsreader-latin-600-normal.woff2", 600)}${fonte("Newsreader", "newsreader-latin-700-normal.woff2", 700)}${fonte("Newsreader", "newsreader-latin-600-italic.woff2", 600, "italic")}
:root{--tinta:#141414;--papel:#faf9f5;--suave:#57554f;--borda:#d9d5ca;--amarelo:#f7dc5c;--marca:#fbe88a}
*{box-sizing:border-box;margin:0;padding:0}
@page{size:1080px 1350px;margin:0}
.s{width:1080px;height:1350px;position:relative;overflow:hidden;background:var(--papel);color:var(--tinta);font-family:'IBM Plex Sans';padding:72px 80px;display:flex;flex-direction:column;page-break-after:always}
.escuro{background:var(--tinta);color:var(--papel)}
.topo{display:flex;justify-content:space-between;align-items:center}
.marca{display:flex;align-items:center;gap:16px;font-weight:600;font-size:26px}.marca svg{width:52px;height:52px}.marca i{font-style:normal;font-weight:400;opacity:.7}
.tag{font-family:'IBM Plex Mono';font-size:22px;letter-spacing:.14em;text-transform:uppercase;border:2px solid currentColor;padding:10px 18px;opacity:.85}
.num{font-family:'Newsreader';font-weight:700;font-size:64px;color:transparent;-webkit-text-stroke:2px var(--tinta)}
.meio{margin-top:auto}
.kicker{font-family:'IBM Plex Mono';font-size:28px;letter-spacing:.06em;color:var(--amarelo);margin-bottom:34px}
h1{font-family:'Newsreader';font-weight:700;font-size:118px;line-height:1.02;letter-spacing:-.025em}
mark{background:linear-gradient(transparent 12%,var(--marca) 12%,var(--marca) 92%,transparent 92%);color:var(--tinta);padding:0 .12em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.sub{font-size:42px;line-height:1.4;opacity:.85;margin-top:40px;max-width:900px}
.rot{font-family:'IBM Plex Mono';font-weight:600;font-size:26px;letter-spacing:.16em;text-transform:uppercase;color:var(--suave)}
.topo + *{margin-top:auto !important}
h2{font-family:'Newsreader';font-weight:600;font-size:92px;line-height:1.08;letter-spacing:-.01em;margin-top:20px}
.caixa{margin-top:44px;background:#fff;border:2px solid var(--borda);border-left:12px solid var(--tinta);padding:36px 40px}
.txt{font-size:46px;line-height:1.4}.txt b,li b{background:linear-gradient(transparent 58%,var(--marca) 58%,var(--marca) 92%,transparent 92%);font-weight:600}
.fonte{font-family:'IBM Plex Mono';font-size:24px;color:var(--suave);margin-top:22px}
ul{list-style:none;margin-top:44px;border-top:2px solid var(--tinta)}
li{display:grid;grid-template-columns:70px 1fr;gap:16px;padding:24px 0;border-bottom:1px solid var(--borda);font-size:40px;line-height:1.3}
li .n{font-family:'IBM Plex Mono';font-weight:600;color:var(--suave);font-size:28px;padding-top:4px}
.rodape{margin-top:auto;padding-top:40px;display:flex;justify-content:space-between;align-items:flex-end;gap:40px}
.pg{font-family:'IBM Plex Mono';font-size:24px;color:var(--suave)}.escuro .pg{color:#aaa}
.arraste{font-family:'IBM Plex Mono';font-weight:600;font-size:26px;background:var(--amarelo);color:var(--tinta);padding:14px 24px;white-space:nowrap}
.aviso{font-size:21px;opacity:.65;max-width:760px;line-height:1.4;text-align:right}
.cta h2{font-weight:700;font-size:100px;line-height:1.03}
.url{margin-top:52px;background:var(--amarelo);color:var(--tinta);font-family:'IBM Plex Mono';font-weight:600;font-size:44px;padding:24px 30px;display:inline-block}
.chips{margin-top:30px;display:flex;gap:16px}.chips span{border:2px solid var(--papel);padding:10px 20px;font-size:26px;font-weight:500}
`;

const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${css}</style></head><body>${slides.map(slide).join("")}</body></html>`;
const arquivoHtml = join(pasta, ".carrossel.html");
writeFileSync(arquivoHtml, html);

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require(require.resolve("playwright", { paths: [process.execPath.replace(/bin\/node$/, "lib/node_modules")] })); }
const navegador = await playwright.chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
await pagina.goto(pathToFileURL(arquivoHtml).href);
await pagina.evaluate(() => document.fonts.ready);

// Confere se algum texto passou do tamanho do slide (aí é preciso encurtar o texto).
const estouros = await pagina.evaluate(() =>
  [...document.querySelectorAll("section.s")].map((s, i) => [i + 1, s.scrollHeight]).filter(([, h]) => h > 1350),
);
const secoes = await pagina.$$("section.s");
for (let i = 0; i < secoes.length; i++) {
  await secoes[i].screenshot({ path: join(pasta, `slide-${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 90 });
}
await pagina.pdf({ path: join(pasta, "carrossel.pdf"), width: "1080px", height: "1350px", printBackground: true });
await navegador.close();
(await import("node:fs")).rmSync(arquivoHtml);

console.log(`${secoes.length} slides gerados em ${pasta}`);
if (estouros.length) {
  console.error(`Texto passou do tamanho em: ${estouros.map(([n]) => `slide ${n}`).join(", ")}. Encurte o texto e gere de novo.`);
  process.exit(1);
}
