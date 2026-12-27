/**
 * Conciliação fiscal (T69, etapa 5 do "agentic first"): compara a CBS e o IBS que a PRÓPRIA NOTA
 * destacou (campos do XML) com o que a calculadora oficial (o porte) calculou para o mesmo item.
 *
 * Só funções puras (testadas em conciliacao.test.ts). Regras:
 *  - Nenhum número novo: "destacado" é o texto do XML convertido para centavos; "calculado" é o que
 *    a calculadora devolveu; a diferença é só uma subtração dos dois.
 *  - Notas de antes de 1º/3/2027 (ano de teste, CBS 0,9% e IBS 0,1%; janeiro e fevereiro de 2027
 *    seguem a regra de 2026 por decisão do STF de 21/12/2026) não são comparadas: o site simula 2027 para
 *    elas, então a diferença seria esperada e não quer dizer erro. Mostramos só o que a nota destacou.
 *  - Até 1 centavo por item (em cada tributo) conta como "confere": é arredondamento.
 */
import type { Destacado } from "./nfe.ts";
import { INICIO_COBRANCA } from "./calendario.ts";

/** Primeiro dia em que a nota e o site usam as mesmas regras: início da cobrança (lib/calendario.ts). */
export const INICIO_COMPARACAO = INICIO_COBRANCA;
/** Diferença de até 1 centavo por item, em cada tributo, é arredondamento. */
export const TOLERANCIA_CENTAVOS = 1;

export type SituacaoItem = "confere" | "diferente" | "sem_destaque" | "nao_calculado" | "ano_de_teste";
export type SituacaoNota = SituacaoItem;

export type ItemParaConciliar = {
  numero: number;
  descricao: string;
  classificacao: string;
  ok: boolean;
  cbsCentavos: number;
  ibsCentavos: number;
  destacado?: Destacado;
};

export type NotaParaConciliar = { chave: string; modelo: string; numero: string; data: string; itens: ItemParaConciliar[] };

export type ItemConciliado = {
  numero: number;
  descricao: string;
  classificacao: string;
  situacao: SituacaoItem;
  destacado: Destacado | null;
  calculado: Destacado | null;
  /** calculado − destacado (positivo: a calculadora deu mais que a nota) */
  diferenca: Destacado | null;
};

export type NotaConciliada = {
  chave: string;
  modelo: string;
  numero: string;
  data: string;
  situacao: SituacaoNota;
  itens: ItemConciliado[];
};

export type Conciliacao = {
  notas: NotaConciliada[];
  contagem: Record<SituacaoNota, number>;
  /** somas só dos itens comparados (confere + diferente) */
  comparado: { itens: number; destacado: Destacado; calculado: Destacado; diferenca: Destacado };
  /** soma do que as notas de 2026 destacaram (não comparado) */
  destacadoAnoDeTeste: Destacado & { itens: number };
};

const soma = (a: Destacado, b: Destacado): Destacado => ({ cbsCentavos: a.cbsCentavos + b.cbsCentavos, ibsCentavos: a.ibsCentavos + b.ibsCentavos });
const zero = (): Destacado => ({ cbsCentavos: 0, ibsCentavos: 0 });

export function conciliarItem(item: ItemParaConciliar, data: string): ItemConciliado {
  const base = { numero: item.numero, descricao: item.descricao, classificacao: item.classificacao };
  const destacado = item.destacado ?? null;
  const calculado = item.ok ? { cbsCentavos: item.cbsCentavos, ibsCentavos: item.ibsCentavos } : null;
  if (data < INICIO_COMPARACAO) return { ...base, situacao: "ano_de_teste", destacado, calculado, diferenca: null };
  if (!destacado) return { ...base, situacao: "sem_destaque", destacado, calculado, diferenca: null };
  if (!calculado) return { ...base, situacao: "nao_calculado", destacado, calculado, diferenca: null };
  const diferenca = { cbsCentavos: calculado.cbsCentavos - destacado.cbsCentavos, ibsCentavos: calculado.ibsCentavos - destacado.ibsCentavos };
  const confere = Math.abs(diferenca.cbsCentavos) <= TOLERANCIA_CENTAVOS && Math.abs(diferenca.ibsCentavos) <= TOLERANCIA_CENTAVOS;
  return { ...base, situacao: confere ? "confere" : "diferente", destacado, calculado, diferenca };
}

/** A situação da nota é a mais importante entre as dos itens. */
const ORDEM: SituacaoItem[] = ["diferente", "nao_calculado", "confere", "sem_destaque", "ano_de_teste"];

export function conciliarNota(n: NotaParaConciliar): NotaConciliada {
  const itens = n.itens.map((i) => conciliarItem(i, n.data));
  const situacao = n.data < INICIO_COMPARACAO ? "ano_de_teste" : (ORDEM.find((s) => itens.some((i) => i.situacao === s)) ?? "sem_destaque");
  return { chave: n.chave, modelo: n.modelo, numero: n.numero, data: n.data, situacao, itens };
}

export function conciliar(notas: NotaParaConciliar[]): Conciliacao {
  const conciliadas = notas.map(conciliarNota);
  const contagem: Record<SituacaoNota, number> = { confere: 0, diferente: 0, sem_destaque: 0, nao_calculado: 0, ano_de_teste: 0 };
  let comparado = { itens: 0, destacado: zero(), calculado: zero() };
  let teste = { ...zero(), itens: 0 };
  for (const n of conciliadas) {
    contagem[n.situacao]++;
    for (const i of n.itens) {
      if ((i.situacao === "confere" || i.situacao === "diferente") && i.destacado && i.calculado)
        comparado = { itens: comparado.itens + 1, destacado: soma(comparado.destacado, i.destacado), calculado: soma(comparado.calculado, i.calculado) };
      if (i.situacao === "ano_de_teste" && i.destacado) teste = { ...soma(teste, i.destacado), itens: teste.itens + 1 };
    }
  }
  return {
    notas: conciliadas,
    contagem,
    comparado: {
      ...comparado,
      diferenca: { cbsCentavos: comparado.calculado.cbsCentavos - comparado.destacado.cbsCentavos, ibsCentavos: comparado.calculado.ibsCentavos - comparado.destacado.ibsCentavos },
    },
    destacadoAnoDeTeste: teste,
  };
}

/** Explicação curta de cada situação (vai para o assistente e para a tela). */
export const EXPLICACAO_SITUACAO: Record<SituacaoItem, string> = {
  confere: "O valor destacado na nota bate com o da calculadora (diferença de até 1 centavo por item).",
  diferente:
    "O valor destacado na nota é diferente do calculado. Causas comuns: classificação (cClassTrib) ou base diferente no emissor, tabela de alíquotas diferente da usada pelo emissor, ou município de incidência diferente. Confira com o contador antes de corrigir a nota.",
  sem_destaque: "A nota não trouxe os valores de CBS e IBS (o emissor ainda não preenche os campos da reforma), então não há o que comparar.",
  nao_calculado: "A calculadora não calculou o item, então não há o que comparar. Veja o motivo em identificar_divergencias.",
  ano_de_teste:
    "Nota de antes de 1º/3/2027: o destaque segue as alíquotas de teste (CBS 0,9% e IBS 0,1%), que valem em 2026 e, por decisão do STF de 21/12/2026, também em janeiro e fevereiro de 2027. O site simula a cobrança de verdade para ela, então não comparamos. A conciliação começa com as notas de 1º/3/2027 em diante.",
};
