"use client";

/**
 * Leitura da foto da nota no NAVEGADOR (T60). A imagem nunca sai do aparelho da pessoa:
 * - o código de barras / QR code é lido pela API BarcodeDetector do próprio navegador (Chrome
 *   no Android e no Mac); onde ela não existe ou não acha a chave (iPhone, Firefox, Windows), pelo
 *   zxing-wasm (MIT), também em WebAssembly e com o arquivo servido pelo próprio site;
 * - o texto é lido pelo Tesseract (OCR de código aberto) rodando em WebAssembly, com os
 *   arquivos servidos pelo próprio site (public/ocr/, ver scripts/leitura-nota/copiar-ocr.mjs).
 * Nada é enviado, guardado em banco, em log ou no Sentry. Só o NCM achado vai, depois, para
 * /api/codigos conferir na tabela oficial (é um código de produto, não dado pessoal).
 *
 * Este módulo só é carregado quando a pessoa escolhe uma foto (import dinâmico), para não
 * pesar a página inicial.
 */
import { interpretarNota, lerCodigo, type LeituraNota } from "./leitura-nota.ts";

export type Progresso = { etapa: "preparando" | "codigos" | "carregando" | "lendo"; percentual: number };

/** Lado maior da imagem entregue ao OCR. Foto de celular (4000 px) fica lenta e não melhora a leitura. */
const LADO_MAXIMO = 2200;

type DetectorDeCodigos = { detect(imagem: ImageBitmapSource): Promise<{ rawValue: string }[]> };
type ConstrutorDetector = new (opcoes: { formats: string[] }) => DetectorDeCodigos;

/**
 * Desenha a foto (já girada pelo EXIF) num canvas de no máximo LADO_MAXIMO px. Sem filtro de cor:
 * o Tesseract já passa para preto e branco, e o filtro de canvas (grayscale/contrast) apagou o
 * texto nos testes.
 */
async function prepararImagem(arquivo: Blob): Promise<{ canvas: HTMLCanvasElement; bitmap: ImageBitmap }> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Este navegador não consegue abrir a imagem.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { canvas, bitmap };
}

/** Chrome no Android/Mac: API do próprio navegador, sem baixar nada. */
async function lerCodigosNativo(bitmap: ImageBitmap): Promise<string[]> {
  const Detector = (globalThis as { BarcodeDetector?: ConstrutorDetector }).BarcodeDetector;
  if (!Detector) return [];
  try {
    const detector = new Detector({ formats: ["qr_code", "code_128"] });
    return (await detector.detect(bitmap)).map((c) => c.rawValue).filter(Boolean);
  } catch {
    return []; // formato não suportado neste aparelho
  }
}

/** Lado maior até onde vale ampliar a foto para o QR (nos testes, foto pequena só deu QR ampliada 2×). */
const LADO_MAXIMO_QR = 3000;

/**
 * Plano B do QR (iPhone, Firefox, computador): zxing-wasm. Tenta na foto do tamanho do canvas e,
 * se não achar a chave, ampliada 2× (até LADO_MAXIMO_QR): em 84 fotos reais de cupom, a ampliação
 * achou QR que a leitura normal não achou.
 */
async function lerCodigosZxing(bitmap: ImageBitmap, origem: string): Promise<string[]> {
  try {
    const { readBarcodes, prepareZXingModule } = await import("zxing-wasm/reader");
    prepareZXingModule({
      overrides: {
        locateFile: (caminho: string, prefixo: string) =>
          caminho.endsWith(".wasm") ? `${origem}/ocr/zxing_reader.wasm` : prefixo + caminho,
      },
    });
    const lado = Math.max(bitmap.width, bitmap.height);
    const escalas = [Math.min(1, LADO_MAXIMO / lado)];
    if (lado * 2 <= LADO_MAXIMO_QR * 1.05) escalas.push(2);
    else if (lado < LADO_MAXIMO_QR) escalas.push(LADO_MAXIMO_QR / lado);
    for (const escala of escalas) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * escala);
      canvas.height = Math.round(bitmap.height * escala);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return [];
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const imagem = ctx.getImageData(0, 0, canvas.width, canvas.height);
      canvas.width = 0;
      const achados = await readBarcodes(imagem, {
        formats: ["QRCode", "Code128"],
        tryHarder: true,
        tryRotate: true,
        tryInvert: false,
        tryDownscale: true,
        maxNumberOfSymbols: 4,
      });
      const textos = achados.filter((r) => r.isValid).map((r) => r.text);
      if (textos.some((t) => lerCodigo(t).chave)) return textos;
    }
  } catch {
    // sem WebAssembly ou arquivo indisponível: segue só com o texto
  }
  return [];
}

async function lerCodigos(bitmap: ImageBitmap, origem: string): Promise<string[]> {
  const nativos = await lerCodigosNativo(bitmap);
  if (nativos.some((t) => lerCodigo(t).chave)) return nativos;
  return [...nativos, ...(await lerCodigosZxing(bitmap, origem))];
}

export async function lerFotoDaNota(
  arquivo: Blob,
  aoProgredir: (p: Progresso) => void,
): Promise<LeituraNota & { textoLido: string }> {
  aoProgredir({ etapa: "preparando", percentual: 0 });
  const { canvas, bitmap } = await prepararImagem(arquivo);
  try {
    const origem = window.location.origin;
    aoProgredir({ etapa: "codigos", percentual: 5 });
    const codigos = await lerCodigos(bitmap, origem);

    aoProgredir({ etapa: "carregando", percentual: 10 });
    const { createWorker, OEM, PSM } = await import("tesseract.js");
    const worker = await createWorker("por", OEM.LSTM_ONLY, {
      workerPath: `${origem}/ocr/worker.min.js`,
      corePath: `${origem}/ocr`,
      langPath: `${origem}/ocr`,
      // guarda o modelo do português no navegador (IndexedDB) para a próxima foto abrir rápido;
      // é um arquivo público do Tesseract, não tem nada da pessoa
      cacheMethod: "write",
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") aoProgredir({ etapa: "lendo", percentual: 20 + Math.round(m.progress * 80) });
      },
    });
    try {
      // SINGLE_BLOCK (o padrão do tesseract.js) leu o DANFE melhor que o AUTO nos testes: o AUTO
      // separa os quadros e perde a chave e as colunas da linha de produto (ver docs/tickets/T60).
      // preserve_interword_spaces mantém os espaços entre as colunas.
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, preserve_interword_spaces: "1" });
      const { data } = await worker.recognize(canvas);
      return { ...interpretarNota(data.text, codigos), textoLido: data.text };
    } finally {
      await worker.terminate();
    }
  } finally {
    bitmap.close();
    canvas.width = 0; // solta a memória da imagem
  }
}
