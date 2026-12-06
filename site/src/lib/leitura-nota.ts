/**
 * Leitura da FOTO de uma nota fiscal (T60). Só PREENCHE a simulação: a pessoa confere cada
 * campo antes de calcular, porque um dígito lido errado viraria um número inventado
 * (regra 3 do AGENTS.md).
 *
 * Este arquivo é só a parte de "entender o texto": recebe o texto que o OCR (Tesseract, no
 * navegador) tirou da imagem, ou o conteúdo do código de barras / QR code, e devolve
 * SUGESTÕES. Não sabe nada de imagem nem de tela, para poder ser testado no `npm test`.
 *
 * O que dá para tirar de cada parte da nota:
 * - Chave de acesso (44 números, embaixo do código de barras do DANFE e no rodapé da NFC-e):
 *   estado de quem emitiu, mês/ano, CNPJ, modelo (55 = NF-e, 65 = NFC-e), série e número.
 *   Tem dígito verificador, então uma chave lida errado é RECUSADA, nunca "corrigida".
 *   A chave NÃO traz valores nem produtos.
 * - QR code da NFC-e: a chave e, só na emissão em contingência (offline), o valor total.
 * - Texto do DANFE: o valor total da nota e as linhas de produto com NCM (8 números).
 *   É a parte mais sujeita a erro, por isso só vira sugestão marcada como "confira".
 */
import { UF_POR_CODIGO } from "./ufs.ts";

/** O que a chave de acesso diz (leiaute da NF-e, Manual de Orientação do Contribuinte). */
export type ChaveLida = {
  chave: string;
  uf: string;
  /** "2027-03" */
  mes: string;
  /** CNPJ (ou CPF, no produtor rural) de quem emitiu, só números */
  documentoEmitente: string;
  modelo: "NF-e" | "NFC-e";
  serie: string;
  numero: string;
};

export type ItemSugerido = {
  /** NCM como apareceu na linha (8 números). Ainda precisa ser conferido na tabela oficial. */
  ncm: string;
  /** valor total do item em centavos, quando a linha deixa claro; null quando não deu */
  valorCentavos: number | null;
  /** a linha lida, para a pessoa ver de onde veio */
  linha: string;
};

export type LeituraNota = {
  chave: ChaveLida | null;
  /** valor total da nota em centavos, quando achado */
  valorTotalCentavos: number | null;
  /** de onde veio o valor total: rótulo do DANFE, QR code (contingência) ou nada */
  origemValor: "texto" | "qrcode" | null;
  itens: ItemSugerido[];
};

/** Dígito verificador da chave (módulo 11, pesos 2 a 9 da direita para a esquerda). */
export function digitoChave(primeiros43: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = primeiros43.length - 1; i >= 0; i--) {
    soma += Number(primeiros43[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** A chave (44 números) é válida? Confere o tamanho, o estado, o modelo e o dígito verificador. */
export function chaveValida(chave: string): boolean {
  if (!/^\d{44}$/.test(chave)) return false;
  if (!UF_POR_CODIGO[chave.slice(0, 2)]) return false;
  const mes = Number(chave.slice(4, 6));
  if (mes < 1 || mes > 12) return false;
  if (!["55", "65"].includes(chave.slice(20, 22))) return false;
  return digitoChave(chave.slice(0, 43)) === Number(chave[43]);
}

/** Quebra uma chave válida nas partes. Devolve null se a chave não passar em `chaveValida`. */
export function lerChave(chave: string): ChaveLida | null {
  if (!chaveValida(chave)) return null;
  return {
    chave,
    uf: UF_POR_CODIGO[chave.slice(0, 2)],
    mes: `20${chave.slice(2, 4)}-${chave.slice(4, 6)}`,
    documentoEmitente: chave.slice(6, 20),
    modelo: chave.slice(20, 22) === "65" ? "NFC-e" : "NF-e",
    serie: String(Number(chave.slice(22, 25))),
    numero: String(Number(chave.slice(25, 34))),
  };
}

/** Letras que o OCR costuma trocar por números (O→0, l→1, S→5, B→8...). Só usado em trechos que já parecem numéricos. */
const TROCAS: Record<string, string> = { O: "0", o: "0", D: "0", Q: "0", I: "1", l: "1", "|": "1", "!": "1", i: "1", Z: "2", z: "2", S: "5", s: "5", B: "8", G: "6", b: "6", T: "7", g: "9", q: "9" };

/**
 * Procura chaves de acesso no texto. A chave costuma vir em blocos de 4 ("3527 0100 ...").
 * Junta os trechos numéricos de cada linha (e da linha seguinte, quando a chave quebra) e
 * fica só com sequências de 44 números que passam no dígito verificador.
 */
export function acharChaves(texto: string): ChaveLida[] {
  const linhas = texto.split(/\r?\n/);
  const achadas = new Map<string, ChaveLida>();
  const testar = (trecho: string) => {
    // troca letras parecidas só dentro de "palavras" feitas apenas de números e dessas letras
    // ("OOOl" vira "0001", "ACESSO" fica como está). O dígito verificador barra o que sobrar.
    const corrigido = trecho
      .split(/\s+/)
      .map((p) => (/^[\dOoDQIl|!iZzSsBGbTgq]+$/.test(p) ? p.replace(/[^\d]/g, (c) => TROCAS[c] ?? c) : p))
      .join(" ");
    const numeros = corrigido.replace(/[^\d]/g, "");
    for (let i = 0; i + 44 <= numeros.length; i++) {
      const lida = lerChave(numeros.slice(i, i + 44));
      if (lida) achadas.set(lida.chave, lida);
    }
  };
  for (let i = 0; i < linhas.length; i++) {
    testar(linhas[i]);
    if (i + 1 < linhas.length) testar(`${linhas[i]} ${linhas[i + 1]}`);
  }
  return [...achadas.values()];
}

/**
 * Lê o conteúdo de um QR code de NFC-e (URL da Sefaz com `?p=chave|versao|ambiente|...`).
 * Na contingência offline o QR traz também o dia e o valor total (vNF):
 *   versão 2: chave|2|tpAmb|dia|vNF|digVal|cIdToken|hash
 *   versão 3: chave|3|tpAmb|dia|vNF|tpIdDest|idDest|assinatura
 * Na emissão normal (online) só traz a chave. Também aceita a chave pura (código de barras do DANFE).
 */
export function lerCodigo(conteudo: string): { chave: ChaveLida | null; valorCentavos: number | null } {
  const limpo = conteudo.trim();
  if (/^\d{44}$/.test(limpo)) return { chave: lerChave(limpo), valorCentavos: null };
  let p: string | null = null;
  try {
    p = new URL(limpo).searchParams.get("p");
  } catch {
    const m = /[?&]p=([^&\s]+)/.exec(limpo);
    p = m ? decodeURIComponent(m[1]) : null;
  }
  if (!p) return { chave: null, valorCentavos: null };
  const partes = p.split("|");
  const chave = lerChave(partes[0] ?? "");
  let valorCentavos: number | null = null;
  if (chave && partes.length >= 5 && /^\d{1,2}$/.test(partes[3]) && /^\d+(\.\d{1,2})?$/.test(partes[4])) {
    valorCentavos = centavosDePonto(partes[4]);
  }
  return { chave, valorCentavos };
}

function centavosDePonto(v: string): number {
  const [inteiro, decimal = ""] = v.split(".");
  return Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
}

/** Valor em reais no formato brasileiro ("1.234,56") → centavos. Só aceita 2 casas decimais. */
export function centavosDeReais(texto: string): number | null {
  const m = /^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/.exec(texto.trim());
  if (!m) return null;
  return Number(m[1].replace(/\./g, "")) * 100 + Number(m[2]);
}

/** Números com vírgula decimal de uma linha, na ordem em que aparecem (inclui quantidades com 3 ou 4 casas). */
function numerosDaLinha(linha: string): string[] {
  return linha.match(/\d{1,3}(?:\.\d{3})+,\d{2,4}|\d+,\d{2,4}/g) ?? [];
}

/** Rótulos do valor total no DANFE da NF-e e no da NFC-e. */
const ROTULOS_TOTAL = [
  /valor\s*total\s*da\s*nota/i,
  /v\.?\s*total\s*da\s*nota/i,
  /valor\s*a\s*pagar/i,
  /valor\s*total\s*r\$/i,
  /total\s*da\s*nota/i,
];

/**
 * Valor total da nota: procura o rótulo e pega o primeiro valor em reais na mesma linha ou nas
 * duas seguintes (no DANFE, o valor fica embaixo do rótulo, às vezes com outros quadros no meio).
 */
export function acharValorTotal(texto: string): number | null {
  const linhas = texto.split(/\r?\n/);
  for (const rotulo of ROTULOS_TOTAL) {
    for (let i = 0; i < linhas.length; i++) {
      const m = rotulo.exec(linhas[i]);
      if (!m) continue;
      // na mesma linha, só o que vem DEPOIS do rótulo
      const depois = linhas[i].slice(m.index + m[0].length);
      const candidatos = [depois, linhas[i + 1] ?? "", linhas[i + 2] ?? ""];
      for (const c of candidatos) {
        const numeros = numerosDaLinha(c).map(centavosDeReais).filter((v): v is number => v !== null);
        if (numeros.length === 0) continue;
        if (c === depois) return numeros[0];
        // embaixo do rótulo, a linha tem os valores de vários quadros: o rótulo do total costuma
        // ser o último da linha de rótulos, então o total é o último valor da linha de baixo
        return numeros[numeros.length - 1];
      }
    }
  }
  return null;
}

/** Troca letras parecidas com números só em "palavras" feitas apenas de números e dessas letras. */
function trocarLetrasParecidas(texto: string): string {
  return texto
    .split(" ")
    .map((p) => (/^[\dOoDQIl!iZzSsBGbTgq.,]+$/.test(p) && /[\d]/.test(p) || /^[Oo]{3,4}$/.test(p) ? p.replace(/[^\d.,]/g, (c) => TROCAS[c] ?? c) : p))
    .join(" ");
}

/**
 * Linhas de produto do DANFE: "CÓDIGO DESCRIÇÃO NCM/SH CST CFOP UN QUANT V.UNIT V.TOTAL ...".
 * O OCR lê as bordas da tabela como "[", "|", "/" ou "j": elas viram espaço antes de procurar.
 * Procura um número de 8 dígitos seguido (logo depois) de um CST/CSOSN (3 ou 4 dígitos) e de um
 * CFOP (4 dígitos começando de 1 a 7). Isso separa o NCM de CEP, telefone e inscrição estadual.
 *
 * Valor do item: depois do CFOP vêm quantidade, valor unitário e valor total. O valor total só é
 * aceito se bater com quantidade × valor unitário (diferença de até 1 centavo). Se o OCR leu
 * qualquer um dos três errado, a conta não fecha e o valor fica em branco: melhor pedir para a
 * pessoa digitar do que sugerir um número errado.
 */
export function acharItens(texto: string): ItemSugerido[] {
  const itens: ItemSugerido[] = [];
  const vistos = new Set<string>();
  for (const bruta of texto.split(/\r?\n/)) {
    const linha = bruta.replace(/\s+/g, " ").trim();
    const limpa = trocarLetrasParecidas(linha.replace(/[[\]|{}()\\/—–_]/g, " ").replace(/\s+/g, " "));
    const m = /(?:^|[^\d.,])(\d{4}\.?\d{2}\.?\d{2}) (\d{3,4}) ([1-7]\d{3})(?![\d,])/.exec(limpa);
    if (!m) continue;
    const ncm = m[1].replace(/\./g, "");
    const resto = limpa.slice(m.index + m[0].length);
    const numeros = numerosDaLinha(resto);
    let valorTotal: number | null = null;
    if (numeros.length >= 3) {
      const qtd = decimalBr(numeros[0]);
      const unitario = decimalBr(numeros[1]);
      const total = centavosDeReais(numeros[2]);
      if (total !== null && Math.abs(Math.round(qtd * unitario * 100) - total) <= 1) valorTotal = total;
    }
    const chave = `${ncm}|${valorTotal}|${linha}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    itens.push({ ncm, valorCentavos: valorTotal, linha: linha.slice(0, 160) });
  }
  return itens.slice(0, 30);
}

/** "1.234,5678" → 1234.5678 (só para a conferência quantidade × valor unitário). */
function decimalBr(t: string): number {
  return Number(t.replace(/\./g, "").replace(",", "."));
}

/** Junta tudo: texto do OCR e, se houver, o conteúdo dos códigos de barras/QR achados na imagem. */
export function interpretarNota(textoOcr: string, codigos: string[] = []): LeituraNota {
  let chave: ChaveLida | null = null;
  let valorQr: number | null = null;
  for (const c of codigos) {
    const lido = lerCodigo(c);
    if (lido.chave && !chave) chave = lido.chave;
    if (lido.valorCentavos !== null && valorQr === null) valorQr = lido.valorCentavos;
  }
  if (!chave) chave = acharChaves(textoOcr)[0] ?? null;
  const valorTexto = acharValorTotal(textoOcr);
  // o QR code é mais confiável que o OCR: quando existe, ele manda
  const valorTotalCentavos = valorQr ?? valorTexto;
  return {
    chave,
    valorTotalCentavos,
    origemValor: valorQr !== null ? "qrcode" : valorTexto !== null ? "texto" : null,
    itens: acharItens(textoOcr),
  };
}

/** Centavos → "1.234,56" (para preencher o campo de valor da simulação). */
export function reaisParaCampo(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
