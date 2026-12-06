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
  /** em quantos rótulos da nota o mesmo valor foi lido (só para origem "texto"); 1 = atenção */
  vezesValor: number;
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
    const grupos = trecho
      .split(/\s+/)
      .map((p) => (/^[\dOoDQIl|!iZzSsBGbTgq.,]+$/.test(p) ? p.replace(/[^\d.,]/g, (c) => TROCAS[c] ?? c) : p))
      .map((p) => p.replace(/[.,]/g, ""))
      .filter((p) => /^\d+$/.test(p));
    // A chave só vale se os grupos lidos somarem EXATAMENTE 44 números, começando e terminando
    // em um grupo inteiro. Sem isso, um número a mais lido pelo OCR (45 no total) deixaria
    // "escorregar" uma janela de 44 que, por azar (1 em 11), passa no dígito verificador.
    for (let a = 0; a < grupos.length; a++) {
      let junto = "";
      for (let b = a; b < grupos.length && junto.length < 45; b++) {
        junto += grupos[b];
        // 45: o OCR grudou um sinal na ponta ("65225 0756 ..."); tenta sem o primeiro e sem o
        // último número. Mesmo se uma dessas passar no DV por azar, o erro fica no fim da chave
        // (código numérico), e o que a tela mostra (estado, mês, CNPJ, modelo, série e número)
        // vem dos 34 primeiros números.
        const tentativas = junto.length === 44 ? [junto] : junto.length === 45 ? [junto.slice(1), junto.slice(0, 44)] : [];
        for (const t of tentativas) {
          const lida = lerChave(t);
          if (lida) achadas.set(lida.chave, lida);
        }
      }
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

/**
 * Rótulos do valor total, em ordem de preferência. `embaixo`: no DANFE da NF-e o valor fica no
 * quadro, embaixo do rótulo. No cupom da NFC-e o valor fica na MESMA linha, à direita; lá não
 * se olha a linha de baixo, porque ela costuma ser a forma de pagamento (valor pago em dinheiro,
 * com troco), que não é o valor da venda.
 */
const ROTULOS_TOTAL: { rotulo: RegExp; embaixo: boolean }[] = [
  { rotulo: /valor\s*total\s*da\s*nota/i, embaixo: true },
  { rotulo: /v\.?\s*total\s*da\s*nota/i, embaixo: true },
  // NFC-e: "VALOR A PAGAR" já desconta os descontos; é o valor da nota (vNF)
  { rotulo: /valor\s*[aà]\s*pagar\s*\(?\s*(r\$)?\s*\)?/i, embaixo: false },
  { rotulo: /valor\s*total\s*\(?\s*r\$\s*\)?/i, embaixo: false },
  { rotulo: /^\W{0,3}total\s*\(?\s*r\$\s*\)?/i, embaixo: false },
];

/**
 * Valor total da nota. Junta o valor de TODOS os rótulos achados (no cupom: "valor total" e
 * "valor a pagar"; no DANFE: o quadro e o canhoto "VALOR TOTAL DA NOTA: R$ ...") e fica com o
 * que mais se repete; no empate, o do rótulo preferido. `vezes` diz em quantos rótulos o mesmo
 * valor apareceu: com 1, a tela pede atenção redobrada (foi lido num lugar só).
 */
export function lerValorTotal(texto: string): { centavos: number; vezes: number } | null {
  const linhas = texto.split(/\r?\n/);
  const achados: { centavos: number; prioridade: number }[] = [];
  ROTULOS_TOTAL.forEach(({ rotulo, embaixo }, prioridade) => {
    for (let i = 0; i < linhas.length; i++) {
      const m = rotulo.exec(linhas[i]);
      if (!m) continue;
      // na mesma linha, só o que vem DEPOIS do rótulo
      const depois = linhas[i].slice(m.index + m[0].length);
      const naLinha = numerosDaLinha(depois).map(centavosDeReais).filter((v): v is number => v !== null);
      if (naLinha.length > 0) {
        achados.push({ centavos: naLinha[0], prioridade });
        continue;
      }
      if (!embaixo) continue;
      for (const c of [linhas[i + 1] ?? "", linhas[i + 2] ?? ""]) {
        const numeros = numerosDaLinha(c).map(centavosDeReais).filter((v): v is number => v !== null);
        // embaixo do rótulo, a linha tem os valores de vários quadros: o rótulo do total costuma
        // ser o último da linha de rótulos, então o total é o último valor da linha de baixo
        if (numeros.length > 0) {
          achados.push({ centavos: numeros[numeros.length - 1], prioridade });
          break;
        }
      }
    }
  });
  if (achados.length === 0) return null;
  const contagem = new Map<number, { vezes: number; prioridade: number }>();
  for (const a of achados) {
    const atual = contagem.get(a.centavos) ?? { vezes: 0, prioridade: a.prioridade };
    contagem.set(a.centavos, { vezes: atual.vezes + 1, prioridade: Math.min(atual.prioridade, a.prioridade) });
  }
  // A linha da forma de pagamento (cartão, débito, crédito, Pix, TEF) só CONFIRMA um valor já
  // achado num rótulo de total; sozinha não vira valor. Dinheiro fica de fora: pode ter troco.
  for (const linha of linhas) {
    if (!/^\W{0,3}(cart[aã]o|d[eé]bito|cr[eé]dito|pix|tef)\b/i.test(linha)) continue;
    const numeros = numerosDaLinha(linha).map(centavosDeReais).filter((v): v is number => v !== null);
    const pago = numeros[numeros.length - 1];
    const atual = pago !== undefined ? contagem.get(pago) : undefined;
    if (atual) atual.vezes += 1;
  }
  const [centavos, { vezes }] = [...contagem.entries()].sort((x, y) => y[1].vezes - x[1].vezes || x[1].prioridade - y[1].prioridade)[0];
  return { centavos, vezes };
}

/** Só o valor (compatibilidade com quem não precisa saber quantas vezes apareceu). */
export function acharValorTotal(texto: string): number | null {
  return lerValorTotal(texto)?.centavos ?? null;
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
  const linhas = texto.split(/\r?\n/).map((bruta) => {
    const linha = bruta.replace(/\s+/g, " ").trim();
    return { linha, limpa: trocarLetrasParecidas(linha.replace(/[[\]|{}()\\/—–_]/g, " ").replace(/\s+/g, " ")) };
  });
  const guardar = (ncm: string, valorTotal: number | null, linha: string) => {
    const chave = `${ncm}|${valorTotal}|${linha}`;
    if (vistos.has(chave)) return;
    vistos.add(chave);
    itens.push({ ncm, valorCentavos: valorTotal, linha: linha.slice(0, 160) });
  };
  linhas.forEach(({ linha, limpa }, i) => {
    // linha da chave de acesso (blocos de 4 números): nada de NCM aqui ("3502 2500 0251 6525")
    if ((limpa.match(/(?:^| )\d{4}(?= |$)/g) ?? []).length >= 7) return;
    // leiaute clássico: "... NCM CST CFOP UN QUANT V.UNIT V.TOTAL ..." na mesma linha
    const m = /(?:^|[^\d.,])(\d{4}\.?\d{2}\.?\d{2}) (\d{3,4}) ([1-7]\d{3})(?![\d,])/.exec(limpa);
    if (m) {
      guardar(m[1].replace(/\./g, ""), valorQueFecha(numerosDaLinha(limpa.slice(m.index + m[0].length))), linha);
      return;
    }
    // leiaute novo da reforma (NT 2026.010) e alguns emissores: "[NCM 69041000]" ou "NCM: 6904.10.00"
    // dentro da descrição, numa linha abaixo da que tem quantidade, valor unitário e total
    const n = /\bNCM\s*:?\s*(\d{4}\.?\d{2}\.?\d{2})(?![\d,])/i.exec(limpa);
    if (n) {
      let valor: number | null = null;
      for (let j = i; j >= Math.max(0, i - 3) && valor === null; j--) valor = valorQueFecha(numerosDaLinha(linhas[j].limpa));
      guardar(n[1].replace(/\./g, ""), valor, linha);
    }
  });
  return itens.slice(0, 30);
}

/**
 * Procura, nos números com vírgula de uma linha, três seguidos em que quantidade × valor unitário
 * dá o valor total (diferença de até 1 centavo). Devolve esse total, ou null se nenhum trio fecha.
 */
function valorQueFecha(numeros: string[]): number | null {
  for (let k = 0; k + 2 < numeros.length && k < 3; k++) {
    const qtd = decimalBr(numeros[k]);
    const unitario = decimalBr(numeros[k + 1]);
    const total = centavosDeReais(numeros[k + 2]);
    if (total !== null && total > 0 && Math.abs(Math.round(qtd * unitario * 100) - total) <= 1) return total;
  }
  return null;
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
  const lido = lerValorTotal(textoOcr);
  const valorTexto = lido?.centavos ?? null;
  // o QR code é mais confiável que o OCR: quando existe, ele manda
  const valorTotalCentavos = valorQr ?? valorTexto;
  return {
    chave,
    valorTotalCentavos,
    origemValor: valorQr !== null ? "qrcode" : valorTexto !== null ? "texto" : null,
    vezesValor: valorQr !== null ? 0 : (lido?.vezes ?? 0),
    // O cupom da NFC-e não imprime NCM: o que parecer NCM ali é pedaço da chave, do CNPJ ou do
    // código de barras do produto. Só procura produtos fora da NFC-e.
    itens: ehNfce(chave, textoOcr) ? [] : acharItens(textoOcr),
  };
}

/** É cupom de NFC-e? Pela chave (modelo 65) ou pelo título impresso no cupom. */
function ehNfce(chave: ChaveLida | null, texto: string): boolean {
  if (chave) return chave.modelo === "NFC-e";
  return /consumidor\s*eletr|nfc-?e\b/i.test(texto);
}

/** Centavos → "1.234,56" (para preencher o campo de valor da simulação). */
export function reaisParaCampo(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
