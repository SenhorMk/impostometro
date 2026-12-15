/**
 * Busca nas tabelas oficiais de NCM (produtos) e NBS (serviços) da Receita (T10).
 * Usada quando o que a pessoa digitou não está no nosso dicionário de atividades.
 *
 * Os dados vêm de src/dados/codigos-oficiais.json, exportado das tabelas da
 * calculadora oficial por scripts/porte/exportar-codigos.ts. Roda só no servidor
 * (o arquivo é grande demais para mandar ao navegador).
 */
import dados from "../dados/codigos-oficiais.json" with { type: "json" };
import { contem, corrigirDigitacao, noSingular, normalizar } from "./busca.ts";

export type Classificacao = { cClassTrib: string; descricao: string };
export type CodigoOficial = {
  tipo: "ncm" | "nbs";
  codigo: string;
  descricao: string;
  /** classificações com tratamento especial que a calculadora aceita para este código, além da 000001 */
  especiais: Classificacao[];
  /** T73: achado só com parte das palavras digitadas (busca ampliada): a pessoa precisa conferir. */
  parecido?: true;
};

type Linha = [string, string, string, string, number[]];
const bruto = dados as unknown as { classificacoes: [string, string][]; codigos: Linha[]; versaoBanco: string };

const indice = bruto.codigos.map((l) => {
  const titulo = normalizar(l[2]);
  const caminho = normalizar(l[3]);
  return { linha: l, titulo, caminho, tituloSingular: noSingular(titulo), caminhoSingular: noSingular(caminho) };
});
const aparece = (x: (typeof indice)[number], p: string) => contem(x.titulo, x.tituloSingular, p) || contem(x.caminho, x.caminhoSingular, p);

export const VERSAO_CODIGOS = bruto.versaoBanco;

/** Palavras das descrições oficiais (5+ letras), para corrigir erro de digitação. Montado só no primeiro uso. */
let vocabulario: Set<string> | null = null;
function vocabularioOficial(): Set<string> {
  vocabulario ??= new Set(indice.flatMap((x) => `${x.titulo} ${x.caminho}`.split(/[^a-z0-9]+/).filter((p) => p.length >= 5)));
  return vocabulario;
}

/**
 * Todas as palavras precisam aparecer (singular ou plural). Pontua: palavra no título > no caminho; código digitado = prefixo.
 * Se nada aparecer, corrige um erro de digitação de uma letra ("servilo" -> "servico") e tenta de novo.
 */
export function buscarCodigos(consulta: string, limite = 8): CodigoOficial[] {
  const achados = buscarExato(consulta, limite);
  if (achados.length > 0 || /\d/.test(consulta)) return achados;
  const corrigida = corrigirDigitacao(consulta, vocabularioOficial());
  return corrigida ? buscarExato(corrigida, limite) : [];
}

/**
 * T73: busca ampliada para a tela, quando buscarCodigos não acha nada. Ignora as palavras que
 * atrapalham, mantendo as mais específicas ("engenharia elétrica" acha "Serviços de engenharia").
 * Tudo volta marcado como `parecido`, para a tela pedir que a pessoa confira.
 */
export function buscarCodigosParecidos(consulta: string, limite = 6): CodigoOficial[] {
  const palavras = normalizar(corrigirDigitacao(consulta, vocabularioOficial()) ?? consulta)
    .split(/\s+/)
    .filter((p) => p.length >= 2)
    .slice(0, 5);
  if (palavras.length < 2) return [];
  // Quantas descrições têm cada palavra: palavra rara diz mais sobre o que a pessoa vende.
  const frequencia = new Map(palavras.map((p) => [p, indice.filter((x) => aparece(x, p)).length]));
  const tentativas: string[][] = [];
  for (let tamanho = palavras.length - 1; tamanho >= 1; tamanho--) {
    const doTamanho = subconjuntos(palavras, tamanho)
      .filter((g) => g.every((p) => (frequencia.get(p) ?? 0) > 0))
      // uma palavra sozinha e comum demais ("servicos") traria qualquer coisa
      .filter((g) => g.length > 1 || (frequencia.get(g[0]) ?? 0) <= 200)
      .sort((a, b) => soma(a, frequencia) - soma(b, frequencia));
    tentativas.push(...doTamanho);
  }
  for (const grupo of tentativas) {
    const r = buscarExato(grupo.join(" "), limite);
    if (r.length > 0) return r.map((c) => ({ ...c, parecido: true as const }));
  }
  return [];
}

function soma(grupo: string[], frequencia: Map<string, number>): number {
  return grupo.reduce((t, p) => t + (frequencia.get(p) ?? 0), 0);
}

function subconjuntos(lista: string[], tamanho: number): string[][] {
  if (tamanho === 0) return [[]];
  if (lista.length < tamanho) return [];
  const [primeira, ...resto] = lista;
  return [...subconjuntos(resto, tamanho - 1).map((g) => [primeira, ...g]), ...subconjuntos(resto, tamanho)];
}

function buscarExato(consulta: string, limite: number): CodigoOficial[] {
  const q = normalizar(consulta);
  const digitos = q.replace(/[.\s-]/g, "");
  let achados: { linha: Linha; pontos: number }[];

  if (/^\d{2,9}$/.test(digitos)) {
    achados = indice.filter((x) => x.linha[1].startsWith(digitos)).map((x) => ({ linha: x.linha, pontos: 100 - x.linha[1].length }));
  } else {
    const palavras = q.split(/\s+/).filter((p) => p.length >= 2);
    if (palavras.length === 0) return [];
    achados = [];
    for (const x of indice) {
      let pontos = 0;
      let todas = true;
      for (const p of palavras) {
        const re = new RegExp(`(^|[^a-z0-9])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
        if (re.test(x.titulo)) pontos += 10;
        else if (re.test(x.caminho)) pontos += 3;
        else if (aparece(x, p)) pontos += 1;
        else {
          todas = false;
          break;
        }
      }
      if (todas) achados.push({ linha: x.linha, pontos: pontos - x.titulo.length / 1000 });
    }
  }

  return achados
    .sort((a, b) => b.pontos - a.pontos || a.linha[1].localeCompare(b.linha[1]))
    .slice(0, limite)
    .map(({ linha: [tipo, codigo, descricao, , esp] }) => ({
      tipo: tipo as "ncm" | "nbs",
      codigo,
      descricao,
      especiais: esp.map((i) => ({ cClassTrib: bruto.classificacoes[i][0], descricao: bruto.classificacoes[i][1] })),
    }));
}

const porCodigo = new Map(bruto.codigos.map((l) => [l[1], l]));

/** Para a importação de XML (T17): classificações especiais possíveis de cada NCM/NBS exato. */
export function especiaisPorCodigo(codigos: string[]): Record<string, { descricao: string; especiais: Classificacao[] } | null> {
  const saida: Record<string, { descricao: string; especiais: Classificacao[] } | null> = {};
  for (const c of codigos) {
    const l = porCodigo.get(c);
    saida[c] = l
      ? { descricao: l[2], especiais: l[4].map((i) => ({ cClassTrib: bruto.classificacoes[i][0], descricao: bruto.classificacoes[i][1] })) }
      : null;
  }
  return saida;
}
