/**
 * Comparação de cenários da mesma análise (T36).
 *
 * "Cenário" é um resultado já calculado (por exemplo, a revisão 1 e a revisão 2 das
 * classificações). Esta comparação NÃO calcula nada: só lê os centavos que a calculadora
 * devolveu em cada cenário e mostra a diferença, item por item.
 *
 * Regras:
 *  - O cenário original nunca é alterado; a comparação só lê os dois lados.
 *  - Cada item é casado pela chave da nota + número do item. Nota que só existe de um lado
 *    é "venda diferente": a diferença dela fica num grupo à parte e nunca é chamada de
 *    efeito de premissa, de regra ou da reforma.
 *  - Para os itens presentes nos dois lados, a diferença é atribuída ao que mudou no item
 *    (classificação, data do cenário, alíquotas, versão da calculadora). Se mudou mais de uma
 *    coisa, o item vai para "mais de uma mudança": não dividimos a diferença entre as causas.
 *  - Item calculado só em um dos lados não tem diferença definida: vai para um grupo próprio.
 *  - Percentual só quando o total original é maior que zero; senão, explica por quê.
 *  - Os grupos somam exatamente a diferença total, ao centavo (conferido nos testes).
 *
 * Só funções puras (testadas em cenarios.test.ts). Nada aqui chama o motor.
 */
import type { ItemCalculado, NotaCalculada } from "./lote.ts";
import type { ItemNota, NotaLida } from "./nfe.ts";
import type { Premissas } from "./premissas.ts";

export type NotaDoCenario = Pick<NotaLida, "chave" | "modelo" | "numero" | "serie" | "data" | "itens">;

export type Cenario = {
  /** como o cenário aparece na tela: "Revisão 1", "Cálculo de 12/03/2027"... */
  nome: string;
  /** quando foi calculado (ISO) */
  calculadoEm: string;
  lote: {
    notas: NotaCalculada[];
    versaoMotor: string;
    versaoTabelaMotor: string;
    versaoTabelaAliquotas: string;
    premissas?: Premissas;
  };
  /** notas como foram calculadas (na mesma ordem de lote.notas), com a classificação usada */
  notas: NotaDoCenario[];
};

export type Causa = "classificacao" | "data" | "aliquotas" | "versao";
export type Grupo = Causa | "varias" | "sem_mudanca" | "calculado_so_num_lado" | "nota_so_no_original" | "nota_so_no_alternativo";

export const NOME_DO_GRUPO: Record<Grupo, string> = {
  classificacao: "Mudança de classificação",
  data: "Mudança da data do cenário",
  aliquotas: "Mudança de alíquotas",
  versao: "Mudança de versão da calculadora ou das tabelas",
  varias: "Mais de uma mudança no mesmo item",
  sem_mudanca: "Nada mudou no item",
  calculado_so_num_lado: "Item calculado em só um dos cenários",
  nota_so_no_original: "Notas que só estão no cenário original",
  nota_so_no_alternativo: "Notas que só estão no cenário novo",
};

export type Totais = { baseCentavos: number; cbsCentavos: number; ibsCentavos: number; totalCentavos: number; itensCalculados: number; itensNaoCalculados: number };

type Lado = {
  cClassTrib: string;
  dataCalculo: string;
  aliquotas: string;
  calculado: boolean;
  baseCentavos: number;
  cbsCentavos: number;
  ibsCentavos: number;
  motivo?: string;
};

export type ItemComparado = {
  chave: string;
  documento: string; // "NF-e 101 série 1"
  item: number;
  descricao: string;
  ncm: string;
  grupo: Grupo;
  causas: Causa[];
  original: Lado | null;
  alternativo: Lado | null;
  /** CBS + IBS do novo menos o original, em centavos; null quando não é definida (calculado só de um lado) */
  diferencaCentavos: number | null;
};

export type ResumoGrupo = { grupo: Grupo; nome: string; itens: number; diferencaCentavos: number };

export type Comparacao = {
  original: { nome: string; calculadoEm: string; totais: Totais; versoes: string };
  alternativo: { nome: string; calculadoEm: string; totais: Totais; versoes: string };
  diferenca: { baseCentavos: number; cbsCentavos: number; ibsCentavos: number; totalCentavos: number };
  /** variação do total CBS + IBS em %, ou null com o motivo */
  percentual: number | null;
  semPercentual?: string;
  mesmasNotas: boolean;
  notasSoNoOriginal: string[];
  notasSoNoAlternativo: string[];
  /** o que mudou para o cenário todo (versões, alíquotas, datas), em frases */
  mudancasGerais: string[];
  /** grupos que explicam a diferença; a soma de diferencaCentavos = diferenca.totalCentavos */
  grupos: ResumoGrupo[];
  /** só os itens em que algo mudou (classificação, data, alíquota, versão, valor ou situação) */
  itens: ItemComparado[];
  /** avisos que precisam aparecer junto da diferença */
  avisos: string[];
};

const textoAliquotas = (a: NotaCalculada["aliquotas"]) => (a ? `CBS ${a.cbs}% · IBS ${a.ibsEstadual}% + ${a.ibsMunicipal}% (${a.status})` : "sem alíquota");
const versoes = (l: Cenario["lote"]) => `calculadora ${l.versaoMotor}, tabelas ${l.versaoTabelaMotor}, alíquotas ${l.versaoTabelaAliquotas}`;

export function totaisDoCenario(c: Cenario): Totais {
  const t: Totais = { baseCentavos: 0, cbsCentavos: 0, ibsCentavos: 0, totalCentavos: 0, itensCalculados: 0, itensNaoCalculados: 0 };
  for (const n of c.lote.notas)
    for (const i of n.itens) {
      if (!i.ok) {
        t.itensNaoCalculados++;
        continue;
      }
      t.baseCentavos += i.baseCentavos ?? 0;
      t.cbsCentavos += i.cbsCentavos ?? 0;
      t.ibsCentavos += i.ibsCentavos ?? 0;
      t.itensCalculados++;
    }
  t.totalCentavos = t.cbsCentavos + t.ibsCentavos;
  return t;
}

type Linha = { nota: NotaDoCenario; calc: NotaCalculada; item: ItemNota | undefined; c: ItemCalculado };

function linhasPorChave(c: Cenario): Map<string, Map<number, Linha>> {
  const m = new Map<string, Map<number, Linha>>();
  c.lote.notas.forEach((calc, k) => {
    const nota = c.notas[k] ?? c.notas.find((n) => n.chave === calc.chave);
    if (!nota) return;
    const itens = new Map<number, Linha>();
    for (const i of calc.itens) itens.set(i.numero, { nota, calc, item: nota.itens.find((x) => x.numero === i.numero), c: i });
    m.set(calc.chave, itens);
  });
  return m;
}

function lado(l: Linha): Lado {
  return {
    cClassTrib: l.item?.classificacaoUsada ?? l.item?.cClassTrib ?? "",
    dataCalculo: l.calc.dataCalculo,
    aliquotas: textoAliquotas(l.calc.aliquotas),
    calculado: l.c.ok,
    baseCentavos: l.c.ok ? (l.c.baseCentavos ?? 0) : 0,
    cbsCentavos: l.c.ok ? (l.c.cbsCentavos ?? 0) : 0,
    ibsCentavos: l.c.ok ? (l.c.ibsCentavos ?? 0) : 0,
    ...(l.c.ok ? {} : { motivo: l.c.mensagem ?? l.c.estado }),
  };
}

const total = (l: Lado | null) => (l && l.calculado ? l.cbsCentavos + l.ibsCentavos : 0);
const documento = (n: NotaDoCenario) => `${n.modelo} ${n.numero || "sem número"}${n.serie ? ` série ${n.serie}` : ""}`;
const dataBR = (iso: string) => iso.split("-").reverse().join("/");

export function compararCenarios(original: Cenario, alternativo: Cenario): Comparacao {
  const a = linhasPorChave(original);
  const b = linhasPorChave(alternativo);
  const versaoMudou = versoes(original.lote) !== versoes(alternativo.lote);

  const itens: ItemComparado[] = [];
  const grupos = new Map<Grupo, ResumoGrupo>();
  const somar = (g: Grupo, d: number) => {
    const r = grupos.get(g) ?? { grupo: g, nome: NOME_DO_GRUPO[g], itens: 0, diferencaCentavos: 0 };
    r.itens++;
    r.diferencaCentavos += d;
    grupos.set(g, r);
  };

  const notasSoNoOriginal: string[] = [];
  const notasSoNoAlternativo: string[] = [];
  const datas = new Set<string>();
  const aliquotas = new Set<string>();

  for (const [chave, itensA] of a) {
    const itensB = b.get(chave);
    if (!itensB) {
      const primeira = [...itensA.values()][0];
      if (primeira) notasSoNoOriginal.push(documento(primeira.nota));
      for (const l of itensA.values()) {
        const o = lado(l);
        somar("nota_so_no_original", -total(o));
        itens.push({ chave, documento: documento(l.nota), item: l.c.numero, descricao: l.item?.descricao ?? "", ncm: l.item?.nbs ?? l.item?.ncm ?? "", grupo: "nota_so_no_original", causas: [], original: o, alternativo: null, diferencaCentavos: -total(o) });
      }
      continue;
    }
    const numeros = new Set([...itensA.keys(), ...itensB.keys()]);
    for (const numero of [...numeros].sort((x, y) => x - y)) {
      const la = itensA.get(numero);
      const lb = itensB.get(numero);
      const o = la ? lado(la) : null;
      const n = lb ? lado(lb) : null;
      const ref = (lb ?? la)!;
      const causas: Causa[] = [];
      if (o && n) {
        if (o.cClassTrib !== n.cClassTrib) causas.push("classificacao");
        if (o.dataCalculo !== n.dataCalculo) {
          causas.push("data");
          datas.add(`${dataBR(o.dataCalculo)} → ${dataBR(n.dataCalculo)}`);
        }
        if (o.aliquotas !== n.aliquotas) {
          causas.push("aliquotas");
          aliquotas.add(`${o.aliquotas} → ${n.aliquotas}`);
        }
        if (versaoMudou) causas.push("versao");
      }
      let grupo: Grupo;
      let diferenca: number | null;
      if (!o || !n || o.calculado !== n.calculado) {
        grupo = "calculado_so_num_lado";
        diferenca = null;
        somar(grupo, total(n) - total(o));
      } else {
        diferenca = total(n) - total(o);
        grupo = causas.length === 0 ? "sem_mudanca" : causas.length === 1 ? causas[0] : "varias";
        somar(grupo, diferenca);
      }
      const mudouAlgo = causas.length > 0 || grupo === "calculado_so_num_lado" || diferenca !== 0;
      if (mudouAlgo)
        itens.push({ chave, documento: documento(ref.nota), item: numero, descricao: ref.item?.descricao ?? "", ncm: ref.item?.nbs ?? ref.item?.ncm ?? "", grupo, causas, original: o, alternativo: n, diferencaCentavos: diferenca });
    }
  }
  for (const [chave, itensB] of b) {
    if (a.has(chave)) continue;
    const primeira = [...itensB.values()][0];
    if (primeira) notasSoNoAlternativo.push(documento(primeira.nota));
    for (const l of itensB.values()) {
      const n = lado(l);
      somar("nota_so_no_alternativo", total(n));
      itens.push({ chave, documento: documento(l.nota), item: l.c.numero, descricao: l.item?.descricao ?? "", ncm: l.item?.nbs ?? l.item?.ncm ?? "", grupo: "nota_so_no_alternativo", causas: [], original: null, alternativo: n, diferencaCentavos: total(n) });
    }
  }

  const ta = totaisDoCenario(original);
  const tb = totaisDoCenario(alternativo);
  const diferenca = {
    baseCentavos: tb.baseCentavos - ta.baseCentavos,
    cbsCentavos: tb.cbsCentavos - ta.cbsCentavos,
    ibsCentavos: tb.ibsCentavos - ta.ibsCentavos,
    totalCentavos: tb.totalCentavos - ta.totalCentavos,
  };

  const mudancasGerais: string[] = [];
  if (versaoMudou) mudancasGerais.push(`Versão: ${versoes(original.lote)} → ${versoes(alternativo.lote)}.`);
  for (const d of datas) mudancasGerais.push(`Data do cenário: ${d}.`);
  for (const x of aliquotas) mudancasGerais.push(`Alíquotas: ${x}.`);
  const classificacoes = itens.filter((i) => i.causas.includes("classificacao")).length;
  if (classificacoes) mudancasGerais.push(`Classificação diferente em ${classificacoes} ${classificacoes === 1 ? "item" : "itens"}.`);

  const mesmasNotas = notasSoNoOriginal.length === 0 && notasSoNoAlternativo.length === 0;
  const avisos: string[] = [];
  if (!mesmasNotas)
    avisos.push(
      "Os dois cenários não têm as mesmas notas. A diferença dessas notas é de vendas diferentes, não de premissa, de regra nem da reforma, e aparece separada.",
    );
  const soNumLado = grupos.get("calculado_so_num_lado");
  if (soNumLado)
    avisos.push(`${soNumLado.itens} ${soNumLado.itens === 1 ? "item foi calculado" : "itens foram calculados"} em só um dos cenários: a diferença desses itens não é comparável e aparece separada.`);
  if (ta.itensNaoCalculados > 0 || tb.itensNaoCalculados > 0)
    avisos.push(`Há itens não calculados (original: ${ta.itensNaoCalculados}; novo: ${tb.itensNaoCalculados}). Eles ficam fora das duas somas.`);
  if (ehRascunhoP(original.lote.premissas) || ehRascunhoP(alternativo.lote.premissas))
    avisos.push("Pelo menos um dos cenários é rascunho (classificação sugerida e não confirmada).");
  if (grupos.has("varias")) avisos.push("Em alguns itens mudou mais de uma coisa ao mesmo tempo; não dá para dizer quanto da diferença veio de cada mudança.");

  let percentual: number | null = null;
  let semPercentual: string | undefined;
  if (ta.totalCentavos <= 0) semPercentual = "O cenário original tem CBS + IBS igual a zero: a variação em percentual não é definida (não dá para dividir por zero).";
  else percentual = (diferenca.totalCentavos / ta.totalCentavos) * 100;

  const ordem: Grupo[] = ["classificacao", "data", "aliquotas", "versao", "varias", "calculado_so_num_lado", "nota_so_no_original", "nota_so_no_alternativo", "sem_mudanca"];
  return {
    original: { nome: original.nome, calculadoEm: original.calculadoEm, totais: ta, versoes: versoes(original.lote) },
    alternativo: { nome: alternativo.nome, calculadoEm: alternativo.calculadoEm, totais: tb, versoes: versoes(alternativo.lote) },
    diferenca,
    percentual,
    ...(semPercentual ? { semPercentual } : {}),
    mesmasNotas,
    notasSoNoOriginal,
    notasSoNoAlternativo,
    mudancasGerais,
    grupos: ordem.flatMap((g) => (grupos.has(g) ? [grupos.get(g)!] : [])),
    itens,
    avisos,
  };
}

const ehRascunhoP = (p: Premissas | undefined) => Boolean(p && p.itensSugeridos > 0);

/** O que mudou num item, em português: "cClassTrib 000001 → 200003; data 10/03/2027 → 01/01/2027". */
export function mudancasDoItem(i: ItemComparado): string {
  const o = i.original;
  const n = i.alternativo;
  if (!o) return "nota só no cenário novo";
  if (!n) return "nota só no cenário original";
  const partes: string[] = [];
  if (i.causas.includes("classificacao")) partes.push(`classificação ${o.cClassTrib || "—"} → ${n.cClassTrib || "—"}`);
  if (i.causas.includes("data")) partes.push(`data ${dataBR(o.dataCalculo)} → ${dataBR(n.dataCalculo)}`);
  if (i.causas.includes("aliquotas")) partes.push(`alíquotas ${o.aliquotas} → ${n.aliquotas}`);
  if (i.causas.includes("versao")) partes.push("versão da calculadora ou das tabelas");
  if (o.calculado !== n.calculado) partes.push(o.calculado ? `deixou de ser calculado (${n.motivo})` : `passou a ser calculado (antes: ${o.motivo})`);
  return partes.join("; ") || "valor diferente sem mudança registrada";
}
