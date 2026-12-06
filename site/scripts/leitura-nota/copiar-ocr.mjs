/**
 * Leitura da foto da nota (T60): copia os arquivos do OCR (Tesseract) de node_modules para
 * public/ocr/, para o navegador baixá-los do PRÓPRIO site, sem CDN de terceiros (nada da pessoa
 * vai para fora, nem o IP). Roda sozinho antes do `npm run dev` e do `npm run build`
 * (predev/prebuild), inclusive na Vercel. A pasta public/ocr/ não vai para o git.
 *
 * O que vai para lá (o navegador só baixa 3 arquivos, ~6 MB, e só quando a pessoa usa a foto):
 * - worker.min.js: o "trabalhador" que roda o OCR fora da tela (tesseract.js, Apache-2.0)
 * - tesseract-core-*.wasm.js: o Tesseract compilado para WebAssembly; o tesseract.js escolhe
 *   a versão certa para o aparelho (com ou sem SIMD)
 * - por.traineddata.gz: o modelo do português (tessdata 4.0.0_best_int, Apache-2.0)
 * - zxing_reader.wasm: leitor de QR code (zxing-wasm, MIT, ~1 MB), usado só onde o navegador
 *   não tem leitor próprio (iPhone, Firefox, computador)
 */
import { copyFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const nm = path.join(site, "node_modules");
const destino = path.join(site, "public", "ocr");
mkdirSync(destino, { recursive: true });

const copiar = (de, para = path.basename(de)) => {
  if (!existsSync(de)) throw new Error(`Arquivo do OCR não encontrado: ${de}. Rode npm install.`);
  copyFileSync(de, path.join(destino, para));
};

copiar(path.join(nm, "tesseract.js", "dist", "worker.min.js"));
const core = path.join(nm, "tesseract.js-core");
for (const f of readdirSync(core).filter((f) => f.endsWith(".wasm.js"))) copiar(path.join(core, f));
copiar(path.join(nm, "@tesseract.js-data", "por", "4.0.0_best_int", "por.traineddata.gz"));
// licenças (Apache-2.0) junto dos arquivos distribuídos
copiar(path.join(nm, "tesseract.js", "dist", "worker.min.js.LICENSE.txt"));
copiar(path.join(nm, "tesseract.js", "LICENSE.md"), "LICENCA-tesseract.js.md");
copiar(path.join(nm, "tesseract.js-core", "LICENSE"), "LICENCA-tesseract.js-core.txt");
copiar(path.join(nm, "zxing-wasm", "dist", "reader", "zxing_reader.wasm"));
copiar(path.join(nm, "zxing-wasm", "LICENSE"), "LICENCA-zxing-wasm.txt");
console.log(`OCR copiado para ${path.relative(site, destino)}/`);
