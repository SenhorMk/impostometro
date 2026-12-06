"use client";

/**
 * Leitura da foto da nota no NAVEGADOR (T60). A imagem nunca sai do aparelho da pessoa:
 * - o código de barras / QR code é lido pela API BarcodeDetector do próprio navegador (Chrome
 *   no Android e no Mac; quem não tem segue só com o texto);
 * - o texto é lido pelo Tesseract (OCR de código aberto) rodando em WebAssembly, com os
 *   arquivos servidos pelo próprio site (public/ocr/, ver scripts/leitura-nota/copiar-ocr.mjs).
 * Nada é enviado, guardado em banco, em log ou no Sentry. Só o NCM achado vai, depois, para
 * /api/codigos conferir na tabela oficial (é um código de produto, não dado pessoal).
 *
 * Este módulo só é carregado quando a pessoa escolhe uma foto (import dinâmico), para não
 * pesar a página inicial.
 */
import { interpretarNota, type LeituraNota } from "./leitura-nota.ts";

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

async function lerCodigos(bitmap: ImageBitmap): Promise<string[]> {
  const Detector = (globalThis as { BarcodeDetector?: ConstrutorDetector }).BarcodeDetector;
  if (!Detector) return [];
  try {
    const detector = new Detector({ formats: ["qr_code", "code_128"] });
    return (await detector.detect(bitmap)).map((c) => c.rawValue).filter(Boolean);
  } catch {
    return []; // formato não suportado neste aparelho: segue só com o texto
  }
}

export async function lerFotoDaNota(
  arquivo: Blob,
  aoProgredir: (p: Progresso) => void,
): Promise<LeituraNota & { textoLido: string }> {
  aoProgredir({ etapa: "preparando", percentual: 0 });
  const { canvas, bitmap } = await prepararImagem(arquivo);
  try {
    aoProgredir({ etapa: "codigos", percentual: 5 });
    const codigos = await lerCodigos(bitmap);

    aoProgredir({ etapa: "carregando", percentual: 10 });
    const { createWorker, OEM, PSM } = await import("tesseract.js");
    const origem = window.location.origin;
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
