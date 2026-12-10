/**
 * Painel do mês (T59): organiza as notas que já foram calculadas e guardadas no histórico.
 *
 * Só funções puras aqui (testadas em painel.test.ts). Quem lê do banco é historico-navegador.ts.
 *
 * Regras que não mudam:
 *  - Nada é recalculado e nenhum número é inventado. Cada valor é a soma, em centavos, do que a
 *    calculadora oficial devolveu para cada item na hora do cálculo (guardado em calculos.detalhe).
 *  - Nenhum dado novo é guardado: o painel lê o mesmo histórico que a pessoa já tem.
 *  - A mesma nota (mesma chave de 44 dígitos) em mais de um cálculo entra UMA vez: vale o cálculo
 *    mais recente (normalmente a revisão com as classificações confirmadas). O painel diz quantas
 *    versões antigas deixou de fora.
 *  - O mês de cada nota é o mês da data de emissão da própria nota (não o dia do cálculo).
 *  - Simulações manuais não entram: são testes de preço, não vendas.
 */
import { mesDeReferencia, nomeDoMes, type CalculoSalvo, type DetalheXml } from "./historico.ts";
import type { Destacado } from "./nfe.ts";
import { celula } from "./planilha.ts";
import { motivosNaoCalculados } from "./preparo.ts";

/** Quantos meses o painel mostra no gráfico (o mês mais recente com notas e os 12 anteriores). */
export const MESES_NO_PAINEL = 13;

export type CalculoComDetalhe = { calculo: CalculoSalvo; detalhe: DetalheXml | null };

export type ItemDoPainel = {
  numero: number;
  descricao: string;
  ncm: string;
  classificacao: string;
  ok: boolean;
  baseCentavos: number;
  cbsCentavos: number;
  ibsCentavos: number;
  mensagem?: string;
  /** T69: CBS e IBS que a própria nota destacou (só notas importadas depois do T69 e que trazem os valores) */
  destacado?: Destacado;
};

export type NotaDoPainel = {
  chave: string;
  modelo: string;
  numero: string;
  serie: string;
  data: string;
  mes: string;
  calculoId: string;
  calculadoEm: string;
  /** classificações sugeridas pelo site e ainda não confirmadas pela pessoa */
  rascunho: boolean;
  versaoMotor: string;
  versaoAliquotas: string;
  baseCentavos: number;
  cbsCentavos: number;
  ibsCentavos: number;
  itensCalculados: number;
  itensNaoCalculados: number;
  itens: ItemDoPainel[];
};

export type NotasDoPainel = {
  notas: NotaDoPainel[];
  /** versões antigas de notas que apareceram de novo num cálculo mais recente (ficaram de fora da soma) */
  substituidas: number;
  /** cálculos de XML guardados só com os totais (lote grande demais): não dá para separar por nota */
  semDetalhe: CalculoSalvo[];
};

const mesValido = (d: string | undefined) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(0, 7) : null);

/**
 * Escolhe os cálculos de XML que podem ter notas nos últimos meses do painel, para não ler
 * o resultado completo de cálculos antigos à toa. Usa o fim do período (ou a data do cálculo).
 */
export function calculosParaOPainel(itens: CalculoSalvo[], meses = MESES_NO_PAINEL): CalculoSalvo[] {
  const xml = itens.filter((c) => c.origem === "xml");
  const fim = (c: CalculoSalvo) => mesValido(c.periodo_fim ?? undefined) ?? mesDeReferencia(c).mes;
  const maisRecente = xml.map(fim).sort().at(-1);
  if (!maisRecente) return [];
  const limite = somarMeses(maisRecente, -(meses - 1));
  return xml.filter((c) => fim(c) >= limite);
}

/** "2027-03" + (-2) → "2027-01" */
export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** Transforma os cálculos guardados em notas, sem repetir a mesma nota. */
export function notasDoPainel(lista: CalculoComDetalhe[]): NotasDoPainel {
  const ordenados = [...lista].sort((a, b) => b.calculo.criado_em.localeCompare(a.calculo.criado_em));
  const vistas = new Set<string>();
  const notas: NotaDoPainel[] = [];
  const semDetalhe: CalculoSalvo[] = [];
  let substituidas = 0;
  for (const { calculo, detalhe } of ordenados) {
    if (calculo.origem !== "xml") continue;
    if (!detalhe || detalhe.tipo !== "xml" || !Array.isArray(detalhe.notas)) {
      semDetalhe.push(calculo);
      continue;
    }
    const lidas = new Map((detalhe.lidas ?? []).map((l) => [l.chave, l]));
    const rascunho = (detalhe.premissas?.itensSugeridos ?? 0) > 0;
    detalhe.notas.forEach((n, i) => {
      const chave = n.chave || `${calculo.id}:${i}`;
      if (vistas.has(chave)) {
        substituidas++;
        return;
      }
      vistas.add(chave);
      const lida = lidas.get(n.chave);
      const data = lida?.data ?? n.dataCalculo;
      const descricoes = new Map((lida?.itens ?? []).map((it) => [it.numero, it]));
      const itens: ItemDoPainel[] = n.itens.map((it) => {
        const l = descricoes.get(it.numero);
        return {
          numero: it.numero,
          descricao: l?.descricao?.trim() || "Item sem descrição",
          ncm: l?.nbs ?? l?.ncm ?? "",
          classificacao: l?.classificacaoUsada ?? l?.cClassTrib ?? "",
          ok: it.ok,
          baseCentavos: it.ok ? (it.baseCentavos ?? 0) : 0,
          cbsCentavos: it.ok ? (it.cbsCentavos ?? 0) : 0,
          ibsCentavos: it.ok ? (it.ibsCentavos ?? 0) : 0,
          ...(it.ok ? {} : { mensagem: it.mensagem }),
          ...(l?.destacado ? { destacado: l.destacado } : {}),
        };
      });
      notas.push({
        chave,
        modelo: lida?.modelo ?? "",
        numero: lida?.numero ?? "",
        serie: lida?.serie ?? "",
        data,
        mes: mesValido(data) ?? mesDeReferencia(calculo).mes,
        calculoId: calculo.id,
        calculadoEm: calculo.criado_em,
        rascunho,
        versaoMotor: calculo.versao_motor,
        versaoAliquotas: calculo.versao_tabela_aliquotas,
        baseCentavos: n.totais.baseCentavos,
        cbsCentavos: n.totais.cbsCentavos,
        ibsCentavos: n.totais.ibsCentavos,
        itensCalculados: n.totais.itensCalculados,
        itensNaoCalculados: n.totais.itensComErro,
        itens,
      });
    });
  }
  return { notas, substituidas, semDetalhe };
}

export type ResumoMes = {
  mes: string;
  rotulo: string;
  notas: number;
  notasRascunho: number;
  itensCalculados: number;
  itensNaoCalculados: number;
  baseCentavos: number;
  cbsCentavos: number;
  ibsCentavos: number;
  totalCentavos: number;
  /** (CBS + IBS) ÷ base dos itens calculados, em %. null sem base. Só uma divisão dos números da calculadora. */
  cargaPercentual: number | null;
  versoesMotor: string[];
  versoesAliquotas: string[];
  /** cálculos do histórico de onde vieram as notas do mês */
  calculos: string[];
};

const juntar = (lista: string[], v: string) => (lista.includes(v) ? lista : [...lista, v].sort());

/** Soma as notas por mês, do mais antigo para o mais recente. Meses sem nota no meio aparecem zerados. */
export function resumoPorMes(notas: NotaDoPainel[]): ResumoMes[] {
  const meses = new Map<string, ResumoMes>();
  for (const n of notas) {
    const m = meses.get(n.mes) ?? mesVazio(n.mes);
    m.notas++;
    if (n.rascunho) m.notasRascunho++;
    m.itensCalculados += n.itensCalculados;
    m.itensNaoCalculados += n.itensNaoCalculados;
    m.baseCentavos += n.baseCentavos;
    m.cbsCentavos += n.cbsCentavos;
    m.ibsCentavos += n.ibsCentavos;
    m.versoesMotor = juntar(m.versoesMotor, n.versaoMotor);
    m.versoesAliquotas = juntar(m.versoesAliquotas, n.versaoAliquotas);
    m.calculos = m.calculos.includes(n.calculoId) ? m.calculos : [...m.calculos, n.calculoId];
    meses.set(n.mes, m);
  }
  const chaves = [...meses.keys()].sort();
  if (chaves.length === 0) return [];
  const lista: ResumoMes[] = [];
  for (let mes = chaves[0]; mes <= chaves.at(-1)!; mes = somarMeses(mes, 1)) lista.push(meses.get(mes) ?? mesVazio(mes));
  for (const m of lista) {
    m.totalCentavos = m.cbsCentavos + m.ibsCentavos;
    m.cargaPercentual = m.baseCentavos > 0 ? (m.totalCentavos / m.baseCentavos) * 100 : null;
  }
  return lista;
}

function mesVazio(mes: string): ResumoMes {
  return {
    mes, rotulo: nomeDoMes(mes), notas: 0, notasRascunho: 0, itensCalculados: 0, itensNaoCalculados: 0,
    baseCentavos: 0, cbsCentavos: 0, ibsCentavos: 0, totalCentavos: 0, cargaPercentual: null,
    versoesMotor: [], versoesAliquotas: [], calculos: [],
  };
}

export type Diferenca = { centavos: number; percentual: number | null };

/** Diferença entre dois valores do mesmo tipo. percentual = null quando o anterior é zero (não dá para dividir). */
export const diferenca = (atual: number, anterior: number): Diferenca => ({
  centavos: atual - anterior,
  percentual: anterior !== 0 ? ((atual - anterior) / Math.abs(anterior)) * 100 : null,
});

export type ProdutoDoMes = {
  /** descrição como veio na nota (a mais usada, quando o mesmo produto tem grafias diferentes) */
  descricao: string;
  ncm: string;
  classificacoes: string[];
  itens: number;
  itensNaoCalculados: number;
  baseCentavos: number;
  cbsCentavos: number;
  ibsCentavos: number;
  totalCentavos: number;
  /** parte do CBS + IBS do mês, em % */
  participacao: number | null;
};

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toUpperCase();

/**
 * Quanto do imposto do mês vem de cada produto ou serviço.
 * O mesmo produto = mesma descrição (sem diferença de acento, maiúscula ou espaço) e mesmo NCM.
 * Ordem: o que mais pesa no CBS + IBS primeiro.
 */
export function produtosDoMes(notas: NotaDoPainel[], mes: string): ProdutoDoMes[] {
  const grupos = new Map<string, ProdutoDoMes & { grafias: Map<string, number> }>();
  let totalMes = 0;
  for (const n of notas) {
    if (n.mes !== mes) continue;
    for (const it of n.itens) {
      const chave = `${normalizar(it.descricao)}|${it.ncm}`;
      const g = grupos.get(chave) ?? {
        descricao: it.descricao, ncm: it.ncm, classificacoes: [], itens: 0, itensNaoCalculados: 0,
        baseCentavos: 0, cbsCentavos: 0, ibsCentavos: 0, totalCentavos: 0, participacao: null, grafias: new Map(),
      };
      g.itens++;
      if (!it.ok) g.itensNaoCalculados++;
      g.baseCentavos += it.baseCentavos;
      g.cbsCentavos += it.cbsCentavos;
      g.ibsCentavos += it.ibsCentavos;
      g.totalCentavos += it.cbsCentavos + it.ibsCentavos;
      totalMes += it.cbsCentavos + it.ibsCentavos;
      if (it.classificacao) g.classificacoes = juntar(g.classificacoes, it.classificacao);
      g.grafias.set(it.descricao, (g.grafias.get(it.descricao) ?? 0) + 1);
      grupos.set(chave, g);
    }
  }
  return [...grupos.values()]
    .map(({ grafias, ...g }) => ({
      ...g,
      descricao: [...grafias].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0],
      participacao: totalMes > 0 ? (g.totalCentavos / totalMes) * 100 : null,
    }))
    .sort((a, b) => b.totalCentavos - a.totalCentavos || b.baseCentavos - a.baseCentavos || a.descricao.localeCompare(b.descricao));
}

export type ForaDoCalculo = {
  calculoId: string;
  calculadoEm: string;
  titulo: string;
  fora: { nome: string; quantidade: number; numeros: string[] }[];
  pendencias: { explicacao: string; quantidade: number }[];
  lacunas: { modelo: string; serie: string; faltando: number; exemplos: string[] }[];
};

export type CoberturaDoMes = {
  notas: number;
  notasComItemNaoCalculado: number;
  notasRascunho: number;
  itensNaoCalculados: { motivo: string; quantidade: number }[];
  /** o que cada importação que trouxe notas deste mês deixou de fora (cancelada, repetida, de outra empresa...) */
  porCalculo: ForaDoCalculo[];
  /** cálculos de XML deste mês guardados só com totais: o painel não consegue separar as notas deles */
  semDetalhe: CalculoSalvo[];
  substituidas: number;
};

/**
 * O que ficou de fora do mês e por quê. A importação registra as notas deixadas de fora por lote
 * (sem a data de cada uma), então a lista mostra cada importação que trouxe notas deste mês.
 */
export function coberturaDoMes(lista: CalculoComDetalhe[], painel: NotasDoPainel, mes: string): CoberturaDoMes {
  const doMes = painel.notas.filter((n) => n.mes === mes);
  const ids = new Set(doMes.map((n) => n.calculoId));
  // também conta o lote cujas notas foram todas substituídas por uma revisão, mas que trouxe notas deste mês
  for (const { calculo, detalhe } of lista)
    if (detalhe?.tipo === "xml" && (detalhe.lidas ?? []).some((l) => mesValido(l.data) === mes)) ids.add(calculo.id);
  const porCalculo: ForaDoCalculo[] = [];
  for (const { calculo, detalhe } of [...lista].sort((a, b) => a.calculo.criado_em.localeCompare(b.calculo.criado_em))) {
    if (!ids.has(calculo.id) || !detalhe?.cobertura) continue;
    const c = detalhe.cobertura;
    const fora = (c.fora ?? []).map((f) => ({ nome: f.nome, quantidade: f.quantidade, numeros: f.numeros }));
    const pendencias = c.pendencias ?? [];
    const lacunas = c.lacunas ?? [];
    if (fora.length + pendencias.length + lacunas.length === 0) continue;
    porCalculo.push({ calculoId: calculo.id, calculadoEm: calculo.criado_em, titulo: calculo.titulo, fora, pendencias, lacunas });
  }
  const semDetalhe = painel.semDetalhe.filter((c) => {
    const ini = mesValido(c.periodo_inicio ?? undefined) ?? mesDeReferencia(c).mes;
    const fim = mesValido(c.periodo_fim ?? undefined) ?? ini;
    return ini <= mes && mes <= fim;
  });
  return {
    notas: doMes.length,
    notasComItemNaoCalculado: doMes.filter((n) => n.itensNaoCalculados > 0).length,
    notasRascunho: doMes.filter((n) => n.rascunho).length,
    // A mensagem da calculadora às vezes traz a data da nota; sem ela, o mesmo motivo aparece uma vez com o total.
    itensNaoCalculados: motivosNaoCalculados(
      doMes.flatMap((n) => n.itens).map((i) => ({ ok: i.ok, mensagem: i.mensagem?.replace(/ e data \d{4}-\d{2}-\d{2}/g, "") })),
    ),
    porCalculo,
    semDetalhe,
    substituidas: painel.substituidas,
  };
}

/* Planilha do mês (para o contador): os produtos e, depois, cada nota. Mesmo formato das outras planilhas. */

/** Código só com números (NCM, chave): ="..." para o Excel não estragar como número. O resto passa por celula(). */
type Celula = string | { codigo: string };
const reaisCsv = (c: number) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")}`; // somas de centavos ≥ 0
const pctCsv = (v: number | null) => (v === null ? "" : v.toFixed(2).replace(".", ","));
const dataCsv = (iso: string) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
const codigo = (s: string): Celula => (/^\d+$/.test(s) ? { codigo: s } : s);
const escrever = (c: Celula) => (typeof c === "string" ? celula(c) : `="${c.codigo}"`);

export function planilhaDoMes(notas: NotaDoPainel[], mes: string): string {
  const doMes = notas.filter((n) => n.mes === mes).sort((a, b) => a.data.localeCompare(b.data) || a.numero.localeCompare(b.numero));
  const r = resumoPorMes(doMes)[0];
  const linhas: Celula[][] = [[`Painel de ${nomeDoMes(mes)}`]];
  if (r) {
    linhas.push(["Notas", String(r.notas), "Base (R$)", reaisCsv(r.baseCentavos), "CBS (R$)", reaisCsv(r.cbsCentavos), "IBS (R$)", reaisCsv(r.ibsCentavos), "CBS + IBS (R$)", reaisCsv(r.totalCentavos)]);
  }
  linhas.push([]);
  linhas.push(["Produto ou serviço", "NCM/NBS", "Classificação (cClassTrib)", "Itens", "Itens não calculados", "Base (R$)", "CBS (R$)", "IBS (R$)", "CBS + IBS (R$)", "Parte do mês (%)"]);
  for (const p of produtosDoMes(doMes, mes)) {
    linhas.push([
      p.descricao, codigo(p.ncm), codigo(p.classificacoes.join(" / ")), String(p.itens), String(p.itensNaoCalculados),
      reaisCsv(p.baseCentavos), reaisCsv(p.cbsCentavos), reaisCsv(p.ibsCentavos), reaisCsv(p.totalCentavos), pctCsv(p.participacao),
    ]);
  }
  linhas.push([]);
  linhas.push(["Data", "Modelo", "Série", "Número", "Chave", "Base (R$)", "CBS (R$)", "IBS (R$)", "Itens calculados", "Itens não calculados", "Classificação", "Tabela de alíquotas", "Versão da calculadora"]);
  for (const n of doMes) {
    linhas.push([
      dataCsv(n.data), n.modelo, codigo(n.serie), codigo(n.numero), codigo(n.chave.includes(":") ? "" : n.chave),
      reaisCsv(n.baseCentavos), reaisCsv(n.cbsCentavos), reaisCsv(n.ibsCentavos), String(n.itensCalculados), String(n.itensNaoCalculados),
      n.rascunho ? "rascunho (sugerida pelo site)" : "confirmada ou da nota", n.versaoAliquotas, n.versaoMotor,
    ]);
  }
  linhas.push([]);
  linhas.push([
    "Somas das notas guardadas no histórico, com os valores da hora de cada cálculo (calculadora oficial da Receita Federal, licença MIT). " +
      "A mesma nota em mais de um cálculo entra uma vez (vale o cálculo mais recente). Simulação: não é apuração oficial e não substitui o contador.",
  ]);
  return "\uFEFF" + linhas.map((l) => l.map(escrever).join(";")).join("\r\n") + "\r\n";
}
