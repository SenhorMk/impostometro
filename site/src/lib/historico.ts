/**
 * Histórico de cálculos (T18): o que guardamos de cada cálculo de quem está logado.
 *
 * Só funções puras aqui (testadas em historico.test.ts). Quem grava e lê do banco é
 * historico-navegador.ts. Nada é recalculado ao reabrir: mostramos exatamente o
 * resultado que a calculadora deu na hora, com as versões usadas.
 */
import type { NotaCalculada } from "./lote.ts";
import type { Cenario } from "./cenarios.ts";
import type { NotaLida } from "./nfe.ts";
import { celula } from "./planilha.ts";
import type { Premissas } from "./premissas.ts";
import type { Cobertura } from "./relatorio.ts";
import type { ResultadoCalculo } from "./tipos.ts";

export type Origem = "manual" | "xml";

export type DetalheManual = { tipo: "manual"; resultado: Extract<ResultadoCalculo, { ok: true }>; descricao: string; cidade: string };
export type DetalheXml = {
  tipo: "xml";
  notas: NotaCalculada[];
  /** dados fiscais das notas (sem cliente final: o importador já descartou nome, CPF e endereço) */
  lidas: Omit<NotaLida, "arquivo" | "avisos" | "emitente" | "autorizacao">[];
  /** T35: revisão, confirmação e origem das classificações usadas (sem XML nem dado pessoal). */
  premissas?: Premissas;
  /** T27: o que a soma representa (empresa, período, notas fora, pendências), para o relatório. Sem nome de arquivo. */
  cobertura?: Cobertura;
};
export type Detalhe = DetalheManual | DetalheXml;

/** Uma linha da tabela public.calculos, como vai para o banco (sem id, dono e data, que o banco preenche). */
export type NovoCalculo = {
  origem: Origem;
  titulo: string;
  base_centavos: number;
  cbs_centavos: number;
  ibs_centavos: number;
  itens_calculados: number;
  itens_com_erro: number;
  versao_motor: string;
  versao_tabela_motor: string;
  versao_tabela_aliquotas: string;
  /** T43: datas das vendas (AAAA-MM-DD). Manual: a data da venda simulada. XML: a primeira e a última nota. */
  periodo_inicio?: string | null;
  periodo_fim?: string | null;
  /** T60: empresa da conta a que o cálculo pertence (null = sem empresa). */
  empresa_id?: string | null;
  detalhe: Detalhe | null;
};

export type CalculoSalvo = Omit<NovoCalculo, "detalhe"> & {
  id: string;
  criado_em: string;
  /** T43: anotação livre da própria pessoa (ex.: "enviado ao contador em 05/02"). Até 500 caracteres. */
  anotacao?: string | null;
};

/** Tamanho máximo da anotação (o banco confere o mesmo limite). */
export const LIMITE_ANOTACAO = 500;

/** Limite do banco para o resultado completo (a coluna aceita até 5.000.000 bytes do texto do jsonb). */
export const LIMITE_DETALHE_BYTES = 4_000_000; // folga: o texto do jsonb no banco tem espaços a mais

/** R$ da calculadora (número com 2 casas) → centavos inteiros. */
export const paraCentavos = (reais: number) => Math.round(reais * 100);

const cortar = (s: string, n = 200) => (s.length > n ? `${s.slice(0, n - 1)}…` : s) || "Cálculo";

export function calculoManual(resultado: ResultadoCalculo, descricao: string, cidade: string): NovoCalculo | null {
  if (!resultado.ok) return null; // erro não vai para o histórico
  return {
    origem: "manual",
    titulo: cortar(descricao ? `${descricao} · ${cidade}` : cidade),
    base_centavos: paraCentavos(resultado.base),
    cbs_centavos: paraCentavos(resultado.cbs.valor),
    ibs_centavos: paraCentavos(resultado.ibsTotal),
    itens_calculados: 1,
    itens_com_erro: 0,
    versao_motor: resultado.versaoMotor,
    versao_tabela_motor: resultado.versaoTabelaMotor,
    versao_tabela_aliquotas: resultado.versaoTabelaAliquotas,
    periodo_inicio: dataValida(resultado.dataFatoGerador),
    periodo_fim: dataValida(resultado.dataFatoGerador),
    detalhe: { tipo: "manual", resultado, descricao, cidade },
  };
}

export type LoteParaSalvar = {
  notas: NotaCalculada[];
  lidas: NotaLida[];
  versaoMotor: string;
  versaoTabelaMotor: string;
  versaoTabelaAliquotas: string;
  premissas?: Premissas;
  cobertura?: Cobertura;
};

export function calculoLote(lote: LoteParaSalvar): NovoCalculo | null {
  if (lote.notas.length === 0 || !lote.versaoMotor) return null;
  const t = lote.notas.reduce(
    (s, n) => ({
      base: s.base + n.totais.baseCentavos,
      cbs: s.cbs + n.totais.cbsCentavos,
      ibs: s.ibs + n.totais.ibsCentavos,
      ok: s.ok + n.totais.itensCalculados,
      erros: s.erros + n.totais.itensComErro,
    }),
    { base: 0, cbs: 0, ibs: 0, ok: 0, erros: 0 },
  );
  const datas = lote.lidas.map((n) => n.data).filter(Boolean).sort();
  const periodo = datas.length === 0 ? "" : datas[0] === datas.at(-1) ? ` · ${dataCurta(datas[0])}` : ` · ${dataCurta(datas[0])} a ${dataCurta(datas.at(-1)!)}`;
  const qtd = lote.notas.length;
  const detalhe: DetalheXml = {
    tipo: "xml",
    notas: lote.notas,
    lidas: lote.lidas.map((n) => ({
      chave: n.chave,
      modelo: n.modelo,
      numero: n.numero,
      serie: n.serie,
      data: n.data,
      municipio: n.municipio,
      uf: n.uf,
      itens: n.itens,
    })),
    ...(lote.premissas ? { premissas: lote.premissas } : {}),
    ...(lote.cobertura ? { cobertura: lote.cobertura } : {}),
  };
  const p = lote.premissas;
  const marca = p ? `${p.revisao > 1 ? ` · revisão ${p.revisao}` : ""}${p.itensSugeridos > 0 ? " · rascunho" : ""}` : "";
  return {
    origem: "xml",
    titulo: cortar(`${qtd} ${qtd === 1 ? "nota" : "notas"} de XML${periodo}${marca}`),
    base_centavos: t.base,
    cbs_centavos: t.cbs,
    ibs_centavos: t.ibs,
    itens_calculados: t.ok,
    itens_com_erro: t.erros,
    versao_motor: lote.versaoMotor,
    versao_tabela_motor: lote.versaoTabelaMotor,
    versao_tabela_aliquotas: lote.versaoTabelaAliquotas,
    periodo_inicio: dataValida(datas[0]),
    periodo_fim: dataValida(datas.at(-1)),
    // Lote grande demais: guarda só os totais (a lista continua certa; reabrir mostra o aviso).
    detalhe: tamanhoJson(detalhe) <= LIMITE_DETALHE_BYTES ? detalhe : null,
  };
}

function dataCurta(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/** Tamanho em bytes do JSON (como o banco mede). */
export function tamanhoJson(v: unknown): number {
  return new TextEncoder().encode(JSON.stringify(v)).length;
}

const dataValida = (d: string | undefined | null) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null);

/* ------------------------------------------------------------------------------------------
 * T43 · Linha do tempo do histórico
 *
 * Tudo aqui só SOMA e ORGANIZA o que já foi calculado e guardado. Nada é recalculado e nenhum
 * número novo é inventado: a soma de um mês é a soma dos cálculos guardados daquele mês.
 * ---------------------------------------------------------------------------------------- */

const mesSaoPaulo = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" });
const NOMES_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/**
 * Mês a que o cálculo se refere (AAAA-MM): o mês das vendas quando sabemos (período),
 * senão o mês em que o cálculo foi feito (cálculos antigos, de antes do T43).
 */
export function mesDeReferencia(c: Pick<CalculoSalvo, "periodo_inicio" | "criado_em">): { mes: string; peloPeriodo: boolean } {
  if (c.periodo_inicio && /^\d{4}-\d{2}/.test(c.periodo_inicio)) return { mes: c.periodo_inicio.slice(0, 7), peloPeriodo: true };
  return { mes: mesSaoPaulo.format(new Date(c.criado_em)).slice(0, 7), peloPeriodo: false };
}

export function nomeDoMes(mes: string): string {
  const [a, m] = mes.split("-");
  return `${NOMES_MES[Number(m) - 1] ?? m} de ${a}`;
}

export type MesDaLinha = {
  mes: string;
  rotulo: string;
  calculos: CalculoSalvo[];
  base_centavos: number;
  cbs_centavos: number;
  ibs_centavos: number;
  itens_com_erro: number;
  /** versões da tabela de alíquotas usadas no mês (mais de uma = a regra mudou no meio) */
  versoes_aliquotas: string[];
  /** algum cálculo do mês entrou pela data em que foi feito (não sabemos a data das vendas) */
  algum_pela_data_do_calculo: boolean;
  /** algum cálculo tem notas de mais de um mês */
  algum_com_varios_meses: boolean;
  /** ids de cálculos que parecem repetidos (mesmo título e mesmos totais): a soma conta os dois */
  possiveis_repetidos: string[];
};

/** Agrupa o histórico por mês de referência, do mais recente para o mais antigo. */
export function linhaDoTempo(itens: CalculoSalvo[]): MesDaLinha[] {
  const meses = new Map<string, MesDaLinha>();
  for (const c of itens) {
    const { mes, peloPeriodo } = mesDeReferencia(c);
    let m = meses.get(mes);
    if (!m) {
      m = {
        mes, rotulo: nomeDoMes(mes), calculos: [], base_centavos: 0, cbs_centavos: 0, ibs_centavos: 0, itens_com_erro: 0,
        versoes_aliquotas: [], algum_pela_data_do_calculo: false, algum_com_varios_meses: false, possiveis_repetidos: [],
      };
      meses.set(mes, m);
    }
    m.calculos.push(c);
    m.base_centavos += c.base_centavos;
    m.cbs_centavos += c.cbs_centavos;
    m.ibs_centavos += c.ibs_centavos;
    m.itens_com_erro += c.itens_com_erro;
    if (!m.versoes_aliquotas.includes(c.versao_tabela_aliquotas)) m.versoes_aliquotas.push(c.versao_tabela_aliquotas);
    if (!peloPeriodo) m.algum_pela_data_do_calculo = true;
    if (c.periodo_inicio && c.periodo_fim && c.periodo_inicio.slice(0, 7) !== c.periodo_fim.slice(0, 7)) m.algum_com_varios_meses = true;
  }
  for (const m of meses.values()) {
    const vistos = new Map<string, string>();
    for (const c of m.calculos) {
      const chave = [c.origem, c.titulo, c.base_centavos, c.cbs_centavos, c.ibs_centavos].join("|");
      const primeiro = vistos.get(chave);
      if (primeiro) {
        if (!m.possiveis_repetidos.includes(primeiro)) m.possiveis_repetidos.push(primeiro);
        m.possiveis_repetidos.push(c.id);
      } else vistos.set(chave, c.id);
    }
    m.versoes_aliquotas.sort();
  }
  return [...meses.values()].sort((a, b) => b.mes.localeCompare(a.mes));
}

/** O cálculo usou uma tabela de alíquotas diferente da atual? (ex.: o Senado mudou a CBS depois) */
export const feitoComOutraTabela = (c: Pick<CalculoSalvo, "versao_tabela_aliquotas">, versaoAtual: string) =>
  c.versao_tabela_aliquotas !== versaoAtual;

/* Planilha do histórico (índice para o contador): uma linha por cálculo guardado. */

const reaisCsv = (c: number) => `${c < 0 ? "-" : ""}${Math.floor(Math.abs(c) / 100)},${String(Math.abs(c) % 100).padStart(2, "0")}`;
const dataCsv = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
const quandoCsv = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

const COLUNAS_HISTORICO = [
  "Mês de referência", "Feito em", "Origem", "Título", "Vendas de", "Vendas até",
  "Base (R$)", "CBS (R$)", "IBS (R$)", "CBS + IBS (R$)", "Itens calculados", "Itens não calculados",
  "Versão da calculadora", "Tabelas da calculadora", "Tabela de alíquotas", "Anotação",
];

/** T60: coluna da empresa, quando a conta tem empresas. */
const COLUNA_EMPRESA = "Empresa";

/**
 * CSV no jeito do Excel brasileiro (";", vírgula decimal, marca UTF-8), como a planilha do lote.
 * Os valores são os mesmos centavos guardados; nada é recalculado.
 */
export function planilhaDoHistorico(itens: CalculoSalvo[], empresaDe?: (c: CalculoSalvo) => string): string {
  const linhas: string[][] = [empresaDe ? [COLUNA_EMPRESA, ...COLUNAS_HISTORICO] : COLUNAS_HISTORICO];
  for (const c of [...itens].sort((a, b) => a.criado_em.localeCompare(b.criado_em))) {
    linhas.push([
      ...(empresaDe ? [empresaDe(c)] : []),
      nomeDoMes(mesDeReferencia(c).mes), quandoCsv.format(new Date(c.criado_em)), c.origem === "xml" ? "XML de notas" : "Simulação manual",
      c.titulo, dataCsv(c.periodo_inicio), dataCsv(c.periodo_fim),
      reaisCsv(c.base_centavos), reaisCsv(c.cbs_centavos), reaisCsv(c.ibs_centavos), reaisCsv(c.cbs_centavos + c.ibs_centavos),
      String(c.itens_calculados), String(c.itens_com_erro),
      c.versao_motor, c.versao_tabela_motor, c.versao_tabela_aliquotas, c.anotacao ?? "",
    ]);
  }
  linhas.push([]);
  linhas.push([
    "Cada linha é um cálculo guardado, com os valores da hora em que foi feito (calculadora oficial da Receita Federal, licença MIT). " +
      "Simulação: não é escrituração nem apuração oficial e não substitui as notas fiscais nem o trabalho do contador.",
  ]);
  return "\uFEFF" + linhas.map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
}

/**
 * T36: um cálculo salvo vira um "cenário" para comparar com outro do histórico.
 * Usa só o que foi guardado na hora (números, versões, premissas): nada é recalculado.
 * O nome leva a data em que foi calculado; o autor é sempre a própria conta (o histórico é por conta).
 */
export function cenarioDoHistorico(c: CalculoSalvo, d: DetalheXml): Cenario {
  const dia = c.criado_em.slice(0, 10).split("-").reverse().join("/");
  const revisao = d.premissas ? ` · revisão ${d.premissas.revisao}` : "";
  return {
    nome: `Cálculo de ${dia}${revisao}`,
    calculadoEm: c.criado_em,
    lote: {
      notas: d.notas,
      versaoMotor: c.versao_motor,
      versaoTabelaMotor: c.versao_tabela_motor,
      versaoTabelaAliquotas: c.versao_tabela_aliquotas,
      ...(d.premissas ? { premissas: d.premissas } : {}),
    },
    notas: d.lidas,
  };
}
