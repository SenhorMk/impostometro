/**
 * Gera os PNG e o favicon.ico da marca a partir dos SVG de public/marca/ (ver docs/marca.md).
 * Usa o Chromium do Playwright para desenhar o SVG e grava:
 *   src/app/apple-icon.png (180 px, ícone do iPhone)
 *   src/app/favicon.ico (16, 32 e 48 px, com a versão "pequena" do selo, sem moldura)
 *   public/marca/selo-mk-512.png e public/marca/calcula-reforma-mkautobots-email.png (e-mails)
 */
import { readFile, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ler = (p) => readFile(path.join(site, p), "utf8");

// O Playwright não é dependência do site (só serve para este script). Usa o instalado
// no projeto ou o global (npm i -g playwright && npx playwright install chromium).
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  const global = execSync("npm root -g").toString().trim();
  ({ chromium } = createRequire(path.join(global, "x.js"))("playwright"));
}
const navegador = await chromium.launch();
async function png(svg, largura, altura, fundo = "transparent") {
  const pagina = await navegador.newPage({ viewport: { width: largura, height: altura } });
  const html = `<html><body style="margin:0;background:${fundo}">${svg
    .replace(/width="[\d.]+" height="[\d.]+"/, `width="${largura}" height="${altura}"`)}</body></html>`;
  await pagina.setContent(html);
  const buf = await pagina.screenshot({ omitBackground: fundo === "transparent", clip: { x: 0, y: 0, width: largura, height: altura } });
  await pagina.close();
  return buf;
}

/** Arquivo .ico com imagens PNG dentro (aceito por todos os navegadores atuais). */
function ico(imagens) {
  const cab = Buffer.alloc(6 + 16 * imagens.length);
  cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(imagens.length, 4);
  let pos = cab.length;
  imagens.forEach(({ tam, buf }, i) => {
    const e = 6 + 16 * i;
    cab.writeUInt8(tam >= 256 ? 0 : tam, e); cab.writeUInt8(tam >= 256 ? 0 : tam, e + 1);
    cab.writeUInt16LE(1, e + 4); cab.writeUInt16LE(32, e + 6);
    cab.writeUInt32LE(buf.length, e + 8); cab.writeUInt32LE(pos, e + 12);
    pos += buf.length;
  });
  return Buffer.concat([cab, ...imagens.map((i) => i.buf)]);
}

const selo = await ler("public/marca/selo-mk.svg");
const pequeno = await ler("public/marca/selo-mk-pequeno.svg");
const horizontal = await ler("public/marca/calcula-reforma-mkautobots.svg");
const largura = Number(horizontal.match(/viewBox="0 0 ([\d.]+) 64"/)[1]);

await writeFile(path.join(site, "src/app/apple-icon.png"), await png(selo, 180, 180, "#141414"));
await writeFile(path.join(site, "public/marca/selo-mk-512.png"), await png(selo, 512, 512));
// E-mail: 2x o tamanho exibido (exibido com 240 px de largura), fundo do papel para não sumir no modo escuro.
const alturaEmail = 128;
const larguraEmail = Math.round((largura / 64) * alturaEmail);
await writeFile(path.join(site, "public/marca/calcula-reforma-mkautobots-email.png"), await png(horizontal, larguraEmail, alturaEmail, "#faf9f5"));
const tamanhos = [16, 32, 48];
const imagens = [];
for (const tam of tamanhos) imagens.push({ tam, buf: await png(pequeno, tam, tam) });
await writeFile(path.join(site, "src/app/favicon.ico"), ico(imagens));
await navegador.close();
console.log("PNG e favicon.ico gerados");
