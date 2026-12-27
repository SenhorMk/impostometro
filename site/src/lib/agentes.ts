/**
 * Ferramentas públicas para sistemas e agentes de IA (T65): a mesma conta do site,
 * em formato que um programa ou um agente (ChatGPT, Claude...) consegue usar.
 *
 * Quem usa: a API pública (/api/v1/...) e o servidor MCP (/api/mcp). As duas portas chamam
 * as MESMAS funções daqui, então nunca respondem coisas diferentes.
 *
 * Regras (AGENTS.md):
 *  - A conta é sempre do porte da calculadora oficial (lib/motor.ts). Nada aqui calcula imposto:
 *    só escolhe a entrada, chama o motor e organiza a resposta. A IA do usuário interpreta;
 *    quem faz a matemática é o motor determinístico.
 *  - Nunca inventa número: item que o motor não calculou volta como "não calculado" com o motivo.
 *  - Transparência em toda resposta: versão da calculadora oficial e das tabelas, alíquota usada
 *    e fonte, redução e artigo da lei, memória de cálculo, data e premissas que nós assumimos.
 *  - LGPD: nenhuma ferramenta pede ou guarda dado pessoal. Só leitura, sem conta, sem banco.
 *
 * Só funções puras ou de leitura de tabelas (testadas em agentes.test.ts).
 */
import banco from "../motor/dados/tabelas.json" with { type: "json" };
import municipiosPorUf from "../dados/municipios.json" with { type: "json" };
import atividades from "../dados/atividades.json" with { type: "json" };
import { ARTIGOS, GLOSSARIO, FONTES } from "../dados/conteudo.ts";
import { COMMIT_CALCULADORA, REPOSITORIO_CALCULADORA, versao as versaoCalculadora } from "../motor/versao.ts";
import { aliquotasPara, avisoProvisorio, VERSAO_TABELA } from "./aliquotas.ts";
import tabelaAliquotas from "../dados/aliquotas.json" with { type: "json" };
import { buscarAtividades, normalizar } from "./busca.ts";
import { buscarCodigos, especiaisPorCodigo } from "./codigos.ts";
import { buscarOficiais } from "./busca-oficial.ts";
import { calcular, dataDoCalculo } from "./motor.ts";
import type { ResultadoCalculo } from "./tipos.ts";

/** Versão do contrato das ferramentas (sobe quando um campo muda de sentido ou some). */
export const VERSAO_API = "1.0.0";

/** Endereço público do site, para os links das respostas. */
export const URL_PUBLICA = (process.env.SITE_URL?.trim() || "https://calculareforma.mkautobots.site").replace(/\/$/, "");

export const AVISO_NAO_OFICIAL =
  "Calcula Reforma by mkautobots não é um site do governo. A conta é feita por uma tradução fiel (porte) da calculadora oficial que a Receita Federal publicou no GitHub sob licença MIT, conferida contra a oficial em 1.519 pedidos a cada mudança. Simulação para planejamento: confira com seu contador antes de decidir.";

export type ErroFerramenta = { ok: false; erro: { codigo: string; mensagem: string; dica?: string } };

export function erro(codigo: string, mensagem: string, dica?: string): ErroFerramenta {
  return { ok: false, erro: { codigo, mensagem, ...(dica ? { dica } : {}) } };
}

// ---------------------------------------------------------------------------
// Transparência: o bloco que acompanha toda resposta
// ---------------------------------------------------------------------------

export type Transparencia = {
  calculadoraOficial: { versao: string; commit: string; repositorio: string; versaoTabelas: string; dataTabelas: string };
  tabelaAliquotas: { versao: string; periodo: string | null; status: string | null; aviso: string | null; fontes: { titulo: string; url: string }[] };
  dataReferencia: string;
  versaoApi: string;
  avisoNaoOficial: string;
  licenca: string;
};

export function transparencia(data: string): Transparencia {
  const v = versaoCalculadora();
  const periodo = aliquotasPara(data);
  return {
    calculadoraOficial: {
      versao: v.versaoApp,
      commit: COMMIT_CALCULADORA,
      repositorio: REPOSITORIO_CALCULADORA,
      versaoTabelas: v.versaoDb,
      dataTabelas: v.dataVersaoDb,
    },
    tabelaAliquotas: {
      versao: VERSAO_TABELA,
      periodo: periodo?.id ?? null,
      status: periodo?.status ?? null,
      aviso: avisoProvisorio(periodo) || null,
      fontes: periodo?.fontes ?? [],
    },
    dataReferencia: data,
    versaoApi: VERSAO_API,
    avisoNaoOficial: AVISO_NAO_OFICIAL,
    licenca: "Calculadora oficial © Receita Federal do Brasil, licença MIT. O porte em TypeScript segue a mesma licença.",
  };
}

// ---------------------------------------------------------------------------
// Validação simples (sem biblioteca: as entradas são pequenas)
// ---------------------------------------------------------------------------

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

function lerData(v: unknown): string | null | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T12:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return null;
  if (v < "2026-01-01" || v > "2099-12-31") return null;
  return v;
}

const MUNICIPIOS = municipiosPorUf as unknown as Record<string, [number, string][]>;
export const UFS = Object.keys(MUNICIPIOS).sort();

/** Acha o código IBGE pela cidade (nome, sem ligar para acento e maiúscula) ou confere o código dado. */
export function resolverMunicipio(uf: string, municipio?: unknown, cidade?: string):
  | { ok: true; codigo: number; nome: string }
  | ErroFerramenta {
  const lista = MUNICIPIOS[uf];
  if (!lista) return erro("UF_INVALIDA", `UF "${uf}" não existe. Use a sigla com 2 letras, por exemplo SP.`);
  if (municipio !== undefined && municipio !== null && municipio !== "") {
    const codigo = typeof municipio === "string" && /^\d{7}$/.test(municipio) ? Number(municipio) : municipio;
    if (typeof codigo !== "number" || !Number.isInteger(codigo)) {
      return erro("MUNICIPIO_INVALIDO", "O código do município precisa ser o código IBGE com 7 números (ex.: 3550308 para São Paulo).");
    }
    const achado = lista.find(([c]) => c === codigo);
    if (!achado) return erro("MUNICIPIO_INVALIDO", `O código IBGE ${codigo} não é de um município de ${uf}.`);
    return { ok: true, codigo: achado[0], nome: achado[1] };
  }
  if (!cidade) {
    return erro(
      "CIDADE_OBRIGATORIA",
      "Informe a cidade onde a venda acontece (campo cidade) ou o código IBGE (campo municipio).",
      "Pergunte ao usuário a cidade. O IBS é dividido entre estado e município, então a calculadora oficial exige o município.",
    );
  }
  const alvo = normalizar(cidade);
  const exato = lista.find(([, nome]) => normalizar(nome) === alvo);
  if (exato) return { ok: true, codigo: exato[0], nome: exato[1] };
  const parecidos = lista.filter(([, nome]) => normalizar(nome).includes(alvo)).slice(0, 5);
  if (parecidos.length === 1) return { ok: true, codigo: parecidos[0][0], nome: parecidos[0][1] };
  return erro(
    "CIDADE_NAO_ENCONTRADA",
    `Não achamos a cidade "${cidade}" em ${uf}.`,
    parecidos.length ? `Você quis dizer: ${parecidos.map(([, n]) => n).join(", ")}?` : "Confira o nome e a UF, ou mande o código IBGE.",
  );
}

// ---------------------------------------------------------------------------
// 1. simular_tributos
// ---------------------------------------------------------------------------

export type EntradaSimulacao = {
  valor?: unknown;
  uf?: unknown;
  cidade?: unknown;
  municipio?: unknown;
  atividade?: unknown;
  codigo?: unknown;
  tipo?: unknown;
  cClassTrib?: unknown;
  data?: unknown;
  seletivo?: unknown;
};

export type Simulacao = {
  ok: true;
  /** o que de fato foi mandado para a calculadora */
  entradaUsada: {
    valor: number;
    uf: string;
    municipio: { codigoIbge: number; nome: string };
    tipo: "ncm" | "nbs";
    codigo: string;
    cClassTrib: string;
    descricaoClassificacao: string | null;
    atividade: { id: string; nome: string } | null;
    data: string;
    seletivo?: "revenda" | "fabricacao";
  };
  /** o que nós assumimos para montar o pedido (o agente deve contar isso ao usuário) */
  premissas: string[];
  resultado: ResultadoCalculo;
  /** resumo pronto para o agente ler, em centavos para não ter erro de arredondamento */
  resumo: {
    calculado: boolean;
    cbsCentavos: number | null;
    ibsCentavos: number | null;
    totalCentavos: number | null;
    percentualSobreVenda: number | null;
    motivoNaoCalculado: string | null;
  };
  limitacoes: string[];
  verNoSite: string;
  transparencia: Transparencia;
};

export const LIMITACOES_SIMULACAO = [
  "É o imposto destacado na venda (débito). Não desconta créditos das compras, que dependem das suas notas de entrada.",
  "Regime regular. A calculadora oficial ainda não calcula as regras próprias do Simples Nacional nem do MEI.",
  "Uma venda (um item) por vez. Para o mês inteiro, use a importação de XML no site.",
  "Em 2027 o IBS é cobrado em caráter de teste (0,05% estado + 0,05% município) e a CBS substitui PIS e Cofins.",
];

const CLASSIFICACOES = new Map(
  banco.tabelas.CLASSIFICACAO_TRIBUTARIA.linhas.map((l) => [String(l[1]), String(l[2])]),
);

const centavos = (v: number) => Math.round(v * 100);

export async function simularTributos(entrada: unknown): Promise<Simulacao | ErroFerramenta> {
  if (!ehObjeto(entrada)) return erro("ENTRADA_INVALIDA", "Mande um objeto JSON com valor, uf, cidade e atividade (ou codigo).");
  const e = entrada as EntradaSimulacao;
  const premissas: string[] = [];

  const valor = typeof e.valor === "string" ? Number(e.valor) : e.valor;
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor <= 0) {
    return erro("VALOR_INVALIDO", "Informe o valor da venda em reais, maior que zero (ex.: 1000 ou 1000.50).");
  }
  if (valor > 1_000_000_000) return erro("VALOR_INVALIDO", "Valor muito alto para uma simulação (máximo R$ 1 bilhão).");
  const valorCentavos = Math.round(valor * 100) / 100;

  const uf = texto(e.uf, 2)?.toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(uf)) return erro("UF_INVALIDA", "Informe a UF com 2 letras (ex.: SP).");
  const local = resolverMunicipio(uf, e.municipio, texto(e.cidade, 80));
  if (!local.ok) return local;

  const dataInformada = lerData(e.data);
  if (dataInformada === null) return erro("DATA_INVALIDA", "Data no formato AAAA-MM-DD, entre 2026 e 2099 (ex.: 2027-01-15).");
  const data = dataDoCalculo(dataInformada);
  if (!dataInformada) premissas.push(`Sem data informada: usamos ${data} (hoje, ou 01/03/2027, início da cobrança, se for antes disso).`);
  else if (data !== dataInformada) premissas.push(`A reforma começa em 2027: a data ${dataInformada} foi trocada por ${data}.`);

  // O que é vendido: código + classificação, ou uma atividade do nosso dicionário.
  let tipo: "ncm" | "nbs";
  let codigo: string;
  let cClassTrib: string;
  let atividade: { id: string; nome: string } | null = null;

  const codigoBruto = texto(e.codigo, 20)?.replace(/[.\s-]/g, "");
  const classBruta = texto(e.cClassTrib, 10)?.replace(/\D/g, "");
  if (codigoBruto) {
    if (!/^\d{8,9}$/.test(codigoBruto)) {
      return erro("CODIGO_INVALIDO", "O código precisa ser um NCM (8 números, produto) ou NBS (9 números, serviço).", "Use buscar_classificacao_fiscal para achar o código.");
    }
    const tipoInformado = texto(e.tipo, 3)?.toLowerCase();
    tipo = codigoBruto.length === 8 ? "ncm" : "nbs";
    if (tipoInformado && tipoInformado !== tipo) {
      return erro("CODIGO_INVALIDO", `Um ${tipoInformado.toUpperCase()} não tem ${codigoBruto.length} números (NCM tem 8, NBS tem 9).`);
    }
    codigo = codigoBruto;
    if (classBruta) {
      cClassTrib = classBruta;
    } else {
      cClassTrib = "000001";
      const especiais = especiaisPorCodigo([codigo])[codigo]?.especiais ?? [];
      premissas.push(
        "Sem cClassTrib informado: usamos 000001 (tributação integral, sem redução)." +
          (especiais.length
            ? ` Este código também aceita classificações especiais (${especiais.slice(0, 5).map((x) => x.cClassTrib).join(", ")}${especiais.length > 5 ? "..." : ""}). Se a venda se enquadrar em uma delas, simule de novo com o cClassTrib certo.`
            : ""),
      );
    }
  } else {
    const pedida = texto(e.atividade, 80);
    if (!pedida) {
      return erro(
        "O_QUE_VENDE_OBRIGATORIO",
        "Diga o que é vendido: campo atividade (ex.: \"restaurante\", \"salão de beleza\") ou campo codigo (NCM/NBS).",
        "Use buscar_classificacao_fiscal para ver as opções.",
      );
    }
    const porId = atividades.find((a) => a.id === pedida.toLowerCase());
    const achadas = porId ? [porId] : buscarAtividades(pedida, 4);
    if (achadas.length === 0) {
      return erro(
        "ATIVIDADE_NAO_ENCONTRADA",
        `"${pedida}" não está no nosso dicionário de atividades.`,
        "Use buscar_classificacao_fiscal com essa descrição para achar o NCM/NBS oficial e simule com o campo codigo.",
      );
    }
    const a = achadas[0];
    tipo = a.tipo as "ncm" | "nbs";
    codigo = a.codigo;
    cClassTrib = classBruta || a.cClassTrib;
    atividade = { id: a.id, nome: a.nome };
    premissas.push(
      `"${pedida}" foi entendido como "${a.nome}" (${tipo.toUpperCase()} ${codigo}, cClassTrib ${cClassTrib}).` +
        (achadas.length > 1 ? ` Outras opções: ${achadas.slice(1).map((x) => `${x.nome} (id ${x.id})`).join("; ")}.` : ""),
    );
  }
  if (!/^\d{6}$/.test(cClassTrib)) return erro("CCLASSTRIB_INVALIDO", "O cClassTrib tem 6 números (ex.: 000001).");

  const seletivo = e.seletivo === "revenda" || e.seletivo === "fabricacao" ? e.seletivo : undefined;
  if (e.seletivo !== undefined && !seletivo) return erro("SELETIVO_INVALIDO", "O campo seletivo aceita \"revenda\" ou \"fabricacao\".");
  const resultado = await calcular({ tipo, codigo, cClassTrib, valor: valorCentavos, municipio: local.codigo, uf, data, seletivo });

  return {
    ok: true,
    entradaUsada: {
      valor: valorCentavos,
      uf,
      municipio: { codigoIbge: local.codigo, nome: local.nome },
      tipo,
      codigo,
      cClassTrib,
      descricaoClassificacao: CLASSIFICACOES.get(cClassTrib) ?? null,
      atividade,
      data,
      ...(seletivo ? { seletivo } : {}),
    },
    premissas,
    resultado,
    resumo: resultado.ok
      ? {
          calculado: true,
          cbsCentavos: centavos(resultado.cbs.valor),
          ibsCentavos: centavos(resultado.ibsTotal),
          totalCentavos: centavos(resultado.total),
          percentualSobreVenda: Math.round(resultado.percentualSobreVenda * 10_000) / 10_000,
          motivoNaoCalculado: null,
        }
      : { calculado: false, cbsCentavos: null, ibsCentavos: null, totalCentavos: null, percentualSobreVenda: null, motivoNaoCalculado: resultado.mensagem },
    limitacoes: LIMITACOES_SIMULACAO,
    verNoSite: URL_PUBLICA + "/",
    transparencia: transparencia(data),
  };
}

// ---------------------------------------------------------------------------
// 2. comparar_cenarios
// ---------------------------------------------------------------------------

export const MAX_CENARIOS = 5;

export async function compararCenarios(entrada: unknown) {
  const lista = ehObjeto(entrada) ? entrada.cenarios : undefined;
  if (!Array.isArray(lista) || lista.length < 2 || lista.length > MAX_CENARIOS) {
    return erro("ENTRADA_INVALIDA", `Mande de 2 a ${MAX_CENARIOS} cenários no campo cenarios. Cada um tem os mesmos campos de simular_tributos e um nome opcional.`);
  }
  const cenarios = [];
  for (const [i, c] of lista.entries()) {
    const nome = (ehObjeto(c) && texto(c.nome, 80)) || `Cenário ${i + 1}`;
    const simulacao = await simularTributos(c);
    cenarios.push({ nome, simulacao });
  }
  const base = cenarios[0];
  const baseOk = base.simulacao.ok && base.simulacao.resumo.calculado ? base.simulacao.resumo : null;

  const diferencas = cenarios.slice(1).map(({ nome, simulacao }) => {
    const resumo = simulacao.ok && simulacao.resumo.calculado ? simulacao.resumo : null;
    if (!baseOk || !resumo) {
      return {
        cenario: nome,
        comparadoCom: base.nome,
        definida: false,
        motivo: "Um dos dois cenários não foi calculado, então não existe diferença a mostrar (não inventamos número).",
      };
    }
    const total = resumo.totalCentavos! - baseOk.totalCentavos!;
    return {
      cenario: nome,
      comparadoCom: base.nome,
      definida: true,
      cbsCentavos: resumo.cbsCentavos! - baseOk.cbsCentavos!,
      ibsCentavos: resumo.ibsCentavos! - baseOk.ibsCentavos!,
      totalCentavos: total,
      pontosPercentuaisSobreVenda: Math.round((resumo.percentualSobreVenda! - baseOk.percentualSobreVenda!) * 10_000) / 10_000,
      variacaoPercentualDoImposto: baseOk.totalCentavos! > 0 ? Math.round((total / baseOk.totalCentavos!) * 1_000_000) / 10_000 : null,
    };
  });

  return {
    ok: true as const,
    comoLer:
      "Cada cenário foi calculado separadamente pela calculadora. As diferenças são só a subtração dos centavos de cada cenário menos o primeiro. Mudou mais de uma coisa entre dois cenários? A diferença é da soma das mudanças.",
    cenarios,
    diferencas,
    transparencia: transparencia(baseOk && base.simulacao.ok ? base.simulacao.entradaUsada.data : dataDoCalculo()),
  };
}

// ---------------------------------------------------------------------------
// 3. consultar_aliquotas
// ---------------------------------------------------------------------------

const TRIBUTOS = new Map(banco.tabelas.TRIBUTO.linhas.map((l) => [Number(l[0]), String(l[1])]));

export function consultarAliquotas(entrada: unknown = {}) {
  const dataInformada = lerData(ehObjeto(entrada) ? entrada.data : undefined);
  if (dataInformada === null) return erro("DATA_INVALIDA", "Data no formato AAAA-MM-DD, entre 2026 e 2099.");
  const data = dataDoCalculo(dataInformada);
  const periodo = aliquotasPara(data);
  const periodos = tabelaAliquotas.periodos.map((p) => ({ id: p.id, vigenciaInicio: p.vigenciaInicio, vigenciaFim: p.vigenciaFim, status: p.status }));
  if (!periodo) {
    return {
      ok: false as const,
      erro: { codigo: "SEM_ALIQUOTA", mensagem: `Ainda não temos alíquotas cadastradas para ${data}.`, dica: "Veja os períodos disponíveis." },
      periodosDisponiveis: periodos,
    };
  }
  return {
    ok: true as const,
    data,
    periodo: {
      id: periodo.id,
      vigenciaInicio: periodo.vigenciaInicio,
      vigenciaFim: periodo.vigenciaFim,
      status: periodo.status,
      aviso: avisoProvisorio(periodo) || null,
    },
    aliquotas: {
      cbs: periodo.cbs,
      ibsEstadual: periodo.ibsEstadual,
      ibsMunicipal: periodo.ibsMunicipal,
      ibsTotal: Math.round((periodo.ibsEstadual + periodo.ibsMunicipal) * 10_000) / 10_000,
      total: Math.round((periodo.cbs + periodo.ibsEstadual + periodo.ibsMunicipal) * 10_000) / 10_000,
      unidade: "% sobre o valor da venda, antes de reduções",
    },
    explicacao: periodo.explicacao,
    fontes: periodo.fontes,
    comoAsReducoesFuncionam:
      "Estas são as alíquotas cheias. Setores com tratamento especial (saúde, educação, alimentos, restaurantes...) têm redução definida pelo cClassTrib: veja consultar_legislacao. A alíquota final de uma venda sai de simular_tributos.",
    periodosDisponiveis: periodos,
    transparencia: transparencia(data),
  };
}

// ---------------------------------------------------------------------------
// 4. buscar_classificacao_fiscal
// ---------------------------------------------------------------------------

export function buscarClassificacaoFiscal(entrada: unknown) {
  const consulta = ehObjeto(entrada) ? texto(entrada.consulta, 120) : undefined;
  if (!consulta || consulta.length < 2) {
    return erro("CONSULTA_INVALIDA", "Mande no campo consulta o que é vendido (ex.: \"pão de queijo\", \"consulta médica\") ou um código NCM/NBS.");
  }
  const data = dataDoCalculo();
  const digitos = consulta.replace(/[.\s-]/g, "");
  const exato = /^\d{8,9}$/.test(digitos) ? especiaisPorCodigo([digitos])[digitos] : undefined;

  let dicionario = buscarAtividades(consulta, 6);
  let oficiais = buscarCodigos(consulta, 8);
  // A busca exige todas as palavras. Se nada aparecer, tenta palavra por palavra (as maiores primeiro)
  // e avisa que a busca foi ampliada, para o agente conferir com mais cuidado.
  let buscaAmpliada = false;
  if (dicionario.length === 0 && oficiais.length === 0 && !/^\d+$/.test(digitos)) {
    const palavras = [...new Set(normalizar(consulta).split(/\s+/).filter((p) => p.length >= 4))].sort((a, b) => b.length - a.length);
    for (const p of palavras.slice(0, 3)) {
      dicionario = [...dicionario, ...buscarAtividades(p, 3).filter((a) => !dicionario.includes(a))];
      oficiais = [...oficiais, ...buscarCodigos(p, 4).filter((c) => !oficiais.some((o) => o.codigo === c.codigo))];
    }
    buscaAmpliada = dicionario.length > 0 || oficiais.length > 0;
  }

  return {
    ok: true as const,
    consulta,
    buscaAmpliada,
    comoUsar:
      "Escolha a linha que descreve a venda e simule com simular_tributos: atividade (campo atividade = id) ou código oficial (campo codigo + cClassTrib). Sem cClassTrib, a simulação usa 000001 (sem redução). Na dúvida entre duas classificações, pergunte ao usuário ou ao contador: a classificação é decisão de quem emite a nota.",
    atividadesDoDicionario: dicionario.map((a) => ({
      id: a.id,
      nome: a.nome,
      tipo: a.tipo,
      codigo: a.codigo,
      cClassTrib: a.cClassTrib,
      descricaoClassificacao: CLASSIFICACOES.get(a.cClassTrib) ?? null,
    })),
    codigoExato: exato === undefined ? null : exato ? { codigo: digitos, tipo: digitos.length === 8 ? "ncm" : "nbs", ...exato } : { codigo: digitos, encontrado: false },
    codigosOficiais: oficiais.map((c) => ({
      ...c,
      classificacaoPadrao: { cClassTrib: "000001", descricao: CLASSIFICACOES.get("000001") ?? "" },
    })),
    classificacoesTributarias: buscarOficiais(consulta, data).filter((r) => r.tipo === "classificacao"),
    fonteDosDados: "Tabelas oficiais da calculadora da Receita (NCM, NBS e cClassTrib) e o dicionário de atividades do Calcula Reforma.",
    transparencia: transparencia(data),
  };
}

// ---------------------------------------------------------------------------
// 5. consultar_legislacao
// ---------------------------------------------------------------------------

type Celula = string | number | null;
type TabelaBruta = { colunas: string[]; linhas: Celula[][] };
const t = banco.tabelas as unknown as Record<string, TabelaBruta>;

function vigente(inicio: Celula, fim: Celula, data: string) {
  return String(inicio) <= data && (fim === null || data <= String(fim));
}

const FUNDAMENTOS = new Map(t.FUNDAMENTACAO_LEGAL.linhas.map((l) => [Number(l[0]), String(l[1])]));
const SITUACOES = new Map(t.SITUACAO_TRIBUTARIA.linhas.map((l) => [Number(l[0]), { cst: String(l[1]), descricao: String(l[2]) }]));

/** Tudo o que as tabelas oficiais dizem sobre uma classificação (cClassTrib), numa data. */
export function fichaDaClassificacao(cClassTrib: string, data: string) {
  const linha = t.CLASSIFICACAO_TRIBUTARIA.linhas.find((l) => l[1] === cClassTrib && vigente(l[7], l[8], data));
  if (!linha) return null;
  const id = Number(linha[0]);
  const fundamentos = t.FUNDAMENTACAO_CLASSIFICACAO.linhas
    .filter((l) => Number(l[1]) === id && vigente(l[3], l[4], data))
    .map((l) => FUNDAMENTOS.get(Number(l[2])))
    .filter((x): x is string => Boolean(x));
  const reducoes = t.PERCENTUAL_REDUCAO.linhas
    .filter((l) => Number(l[1]) === id && vigente(l[4], l[5], data))
    .map((l) => ({ tributo: TRIBUTOS.get(Number(l[2])) ?? String(l[2]), percentualReducao: Number(l[3]) }));
  return {
    cClassTrib,
    descricao: String(linha[2]),
    situacaoTributaria: SITUACOES.get(Number(linha[4])) ?? null,
    tipoAliquota: String(linha[5]),
    aplicaA: linha[6] ? String(linha[6]) : null,
    fundamentacaoLegal: fundamentos,
    reducoes,
    modeloMemoriaCalculo: String(linha[3]),
    vigenciaInicio: String(linha[7]),
    vigenciaFim: linha[8] === null ? null : String(linha[8]),
  };
}

export function consultarLegislacao(entrada: unknown) {
  if (!ehObjeto(entrada)) return erro("ENTRADA_INVALIDA", "Mande cClassTrib (6 números) ou consulta (texto).");
  const dataInformada = lerData(entrada.data);
  if (dataInformada === null) return erro("DATA_INVALIDA", "Data no formato AAAA-MM-DD, entre 2026 e 2099.");
  const data = dataDoCalculo(dataInformada);
  const cClassTrib = texto(entrada.cClassTrib, 10)?.replace(/\D/g, "");
  const consulta = texto(entrada.consulta, 120);

  if (cClassTrib) {
    if (!/^\d{6}$/.test(cClassTrib)) return erro("CCLASSTRIB_INVALIDO", "O cClassTrib tem 6 números (ex.: 200047).");
    const ficha = fichaDaClassificacao(cClassTrib, data);
    if (!ficha) return erro("CCLASSTRIB_NAO_ENCONTRADO", `A classificação ${cClassTrib} não existe nas tabelas oficiais para ${data}.`, "Use buscar_classificacao_fiscal.");
    return {
      ok: true as const,
      classificacao: ficha,
      lei: { titulo: FONTES.lei.titulo, url: FONTES.lei.url },
      comoLer:
        "fundamentacaoLegal são os artigos da LC 214/2025 que a calculadora oficial cita para essa classificação. percentualReducao é quanto a alíquota cheia diminui (60 = paga 40% da alíquota).",
      transparencia: transparencia(data),
    };
  }

  if (!consulta || consulta.length < 2) return erro("ENTRADA_INVALIDA", "Mande cClassTrib (6 números) ou consulta (texto com 2 a 120 letras).");
  const q = normalizar(consulta);
  const palavras = q.split(/\s+/).filter((p) => p.length >= 2);
  const contem = (alvo: string) => palavras.every((p) => normalizar(alvo).includes(p));

  return {
    ok: true as const,
    consulta,
    classificacoes: buscarOficiais(consulta, data)
      .filter((r) => r.tipo === "classificacao")
      .map((r) => fichaDaClassificacao(r.codigo, data))
      .filter(Boolean),
    glossario: GLOSSARIO.filter((g) => contem(`${g.termo} ${g.definicao}`)).map((g) => ({
      termo: g.termo,
      definicao: g.definicao,
      fontes: g.fontes.map((f) => FONTES[f]),
    })),
    artigos: ARTIGOS.filter((a) => contem(`${a.titulo} ${a.descricao} ${a.secoes.map((s) => s.titulo + " " + s.paragrafos.join(" ")).join(" ")}`))
      .slice(0, 5)
      .map((a) => ({ titulo: a.titulo, resumo: a.descricao, atualizadoEm: a.atualizadoEm, url: `${URL_PUBLICA}/artigos/${a.slug}` })),
    lei: { titulo: FONTES.lei.titulo, url: FONTES.lei.url },
    aviso: "Resumo para orientação, não é parecer jurídico. O texto que vale é o da lei (link acima).",
    transparencia: transparencia(data),
  };
}
