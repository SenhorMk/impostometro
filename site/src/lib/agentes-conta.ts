/**
 * Ferramentas PRIVADAS do conector de IA (T67): o assistente lê a conta da pessoa que o autorizou.
 *
 * Só funções que recebem os dados prontos (por uma "fonte"), para serem testadas sem banco
 * (agentes-conta.test.ts). Quem lê do banco é agentes-conta-dados.ts, sempre com o token da
 * própria pessoa: as regras do banco (RLS) garantem que só aparecem as linhas dela.
 *
 * Regras que valem para todas:
 *  - Nada é recalculado e nenhum número é inventado: as somas são dos centavos que a calculadora
 *    oficial devolveu na hora de cada cálculo guardado (as mesmas funções do painel do mês).
 *  - Só leitura, com uma exceção: importar_xml pode guardar no histórico, e só se a pessoa ligou
 *    essa permissão na conta E o pedido pediu guardar (os assistentes pedem confirmação antes).
 *  - Cada ferramenta obedece às permissões (agentes-permissoes.ts): ferramenta desligada ou
 *    empresa não liberada não aparece.
 *  - Toda resposta leva o bloco de transparência (versões, fonte da alíquota, aviso).
 */
import { erro, transparencia, URL_PUBLICA, type ErroFerramenta } from "./agentes.ts";
import { empresaLiberada, ONDE_MUDAR, podeUsar, type NomePrivada, type Permissoes } from "./agentes-permissoes.ts";
import { VERSAO_TABELA } from "./aliquotas.ts";
import { especiaisPorCodigo } from "./codigos.ts";
import { avisoEmitenteDiferente, rotuloEmpresa, type EmpresaSalva } from "./empresas.ts";
import { calculoLote, feitoComOutraTabela, mesDeReferencia, nomeDoMes, type CalculoSalvo, type DetalheXml, type NovoCalculo } from "./historico.ts";
import { calcularNota, versaoDoLote } from "./lote.ts";
import { juntarResultado, pedidoDaNota } from "./lote-pedidos.ts";
import { dataDoCalculo } from "./motor.ts";
import { lerNota, xmlSuspeito, type NotaLida } from "./nfe.ts";
import { coberturaDoMes, notasDoPainel, planilhaDoMes, produtosDoMes, resumoPorMes, somarMeses, type CalculoComDetalhe, type NotaDoPainel } from "./painel.ts";
import { aplicarClassificacoes, resumirPremissas, SUGESTAO_PADRAO } from "./premissas.ts";
import {
  DIAS_PARA_VENCER,
  EXPLICACAO_SITUACAO_APROVACAO,
  resumoApagar,
  resumoGuardar,
  situacaoAgora,
  TITULO_ACAO,
  type AprovacaoSalva,
  type NovaAprovacao,
} from "./aprovacoes.ts";
import { conciliar, EXPLICACAO_SITUACAO, type NotaParaConciliar } from "./conciliacao.ts";
import { prepararAnalise } from "./preparo.ts";
import { resumirCobertura } from "./relatorio.ts";

/** De onde vêm os dados da conta (no site: o Supabase com o token da pessoa). */
export type FonteDaConta = {
  empresas(): Promise<EmpresaSalva[]>;
  /** cálculos de XML da conta, sem o resultado completo, do mais novo para o mais antigo */
  calculosXml(): Promise<CalculoSalvo[]>;
  /** resultado completo (notas e itens) de alguns cálculos */
  detalhes(ids: string[]): Promise<Map<string, DetalheXml | null>>;
  /** grava no histórico da conta (só importar_xml, com permissão) */
  guardar(novo: NovoCalculo): Promise<{ id: string }>;
  /** T69: pedidos de aprovação da conta, do mais novo para o mais antigo */
  aprovacoes(): Promise<AprovacaoSalva[]>;
  /** T69: cria um pedido de aprovação (quem grava é o servidor, com o dono fixo) */
  pedirAprovacao(nova: NovaAprovacao): Promise<{ id: string; vence_em: string }>;
};

/** A decisão de importação da conta (mesma regra da tela de importar: docs/acesso.md). */
export type DecisaoImportacao = { status: number; situacao: string; limiteNotas: number; mensagem: string };

export type ContextoConta = {
  fonte: FonteDaConta;
  permissoes: Permissoes;
  acessoImportacao: () => Promise<DecisaoImportacao>;
  agora?: Date;
};

/** Quantos cálculos (com o resultado completo) uma pergunta lê no máximo. */
export const MAX_CALCULOS_LIDOS = 24;
export const MAX_NOTAS_POR_PAGINA = 25;
export const MAX_ARQUIVOS_XML = 20;
/** Texto total dos XMLs de um pedido (o endereço do conector aceita até 3 MB por mensagem). */
export const MAX_BYTES_XML = 2_500_000;
/** Planilha maior que isso não cabe bem numa conversa: mandamos baixar no site. */
export const MAX_BYTES_PLANILHA = 300_000;

export const AVISO_SIMULACAO =
  "Simulação com a calculadora oficial da Receita Federal (licença MIT), feita pelo Calcula Reforma (site não oficial). Não é apuração oficial e não substitui o contador.";

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const texto = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const hoje = (ctx: ContextoConta) => (ctx.agora ?? new Date()).toISOString().slice(0, 10);

function semPermissao(nome: NomePrivada): ErroFerramenta {
  return erro(
    "FERRAMENTA_DESLIGADA",
    `A pessoa desligou esta ferramenta para assistentes de IA.`,
    `Se ela quiser usar, pode ligar no site: ${ONDE_MUDAR} (${URL_PUBLICA}/conta/seguranca). Ferramenta: ${nome}.`,
  );
}

// ---------------------------------------------------------------------------
// Empresa e período pedidos
// ---------------------------------------------------------------------------

export type Periodo = { de: string; ate: string; rotulo: string; mes: string | null };

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const DIA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** mes (AAAA-MM) ou de/ate (AAAA-MM-DD ou AAAA-MM). Sem nada: null (tudo). */
export function lerPeriodo(e: Objeto): Periodo | null | ErroFerramenta {
  const mes = texto(e.mes, 10);
  if (mes) {
    if (!MES.test(mes)) return erro("MES_INVALIDO", `Mês "${mes}" inválido. Use AAAA-MM, por exemplo 2027-03.`);
    return { de: `${mes}-01`, ate: `${mes}-31`, rotulo: nomeDoMes(mes), mes };
  }
  const de = texto(e.de, 10);
  const ate = texto(e.ate, 10);
  if (!de && !ate) return null;
  const inicio = MES.test(de) ? `${de}-01` : de;
  const fim = MES.test(ate) ? `${ate}-31` : ate;
  if ((inicio && !DIA.test(inicio)) || (fim && !DIA.test(fim))) return erro("PERIODO_INVALIDO", "Use datas AAAA-MM-DD (ou meses AAAA-MM) em de e ate.");
  const p = { de: inicio || "0000-01-01", ate: fim || "9999-12-31" };
  if (p.de > p.ate) return erro("PERIODO_INVALIDO", "A data de início (de) vem depois da data final (ate).");
  const rotulo = `${inicio ? inicio.split("-").reverse().join("/") : "o começo"} a ${fim ? fim.split("-").reverse().join("/") : "hoje"}`;
  return { ...p, rotulo, mes: inicio && fim && inicio.slice(0, 7) === fim.slice(0, 7) ? inicio.slice(0, 7) : null };
}

/** Acha a empresa pelo id, pelo nome (apelido) ou pelo CNPJ, entre as liberadas. */
export function acharEmpresa(liberadas: EmpresaSalva[], valor: string): EmpresaSalva | null {
  const v = valor.trim();
  const digitos = v.replace(/\D/g, "");
  return (
    liberadas.find((e) => e.id === v) ??
    (digitos.length === 14 ? liberadas.find((e) => e.cnpj === digitos) : undefined) ??
    liberadas.find((e) => normalizar(e.apelido) === normalizar(v)) ??
    (() => {
      const parecidas = liberadas.filter((e) => normalizar(e.apelido).includes(normalizar(v)));
      return parecidas.length === 1 ? parecidas[0] : undefined;
    })() ??
    null
  );
}

const fimDoCalculo = (c: CalculoSalvo) => c.periodo_fim ?? c.periodo_inicio ?? `${mesDeReferencia(c).mes}-01`;
const inicioDoCalculo = (c: CalculoSalvo) => c.periodo_inicio ?? `${mesDeReferencia(c).mes}-01`;

type Carga = {
  liberadas: EmpresaSalva[];
  empresa: EmpresaSalva | null;
  periodo: Periodo | null;
  lista: CalculoComDetalhe[];
  /** cálculos do período que não foram lidos por passar do limite */
  naoLidos: number;
  nomeDaEmpresa: (id: string | null | undefined) => string;
};

/** Lê empresas e os cálculos do período (respeitando as empresas liberadas). */
async function carregar(ctx: ContextoConta, e: Objeto): Promise<Carga | ErroFerramenta> {
  const periodo = lerPeriodo(e);
  if (periodo && "ok" in periodo) return periodo;
  const todas = await ctx.fonte.empresas();
  const liberadas = todas.filter((x) => empresaLiberada(ctx.permissoes, x.id));
  let empresa: EmpresaSalva | null = null;
  const pedida = texto(e.empresa, 80);
  if (pedida) {
    empresa = acharEmpresa(liberadas, pedida);
    if (!empresa)
      return erro(
        "EMPRESA_NAO_ENCONTRADA",
        `Não achamos a empresa "${pedida}" entre as liberadas para assistentes.`,
        liberadas.length ? `Empresas liberadas: ${liberadas.map((x) => x.apelido).join(", ")}. Use listar_empresas.` : "Nenhuma empresa liberada. Use listar_empresas.",
      );
  }
  const calculos = (await ctx.fonte.calculosXml()).filter(
    (c) =>
      (empresa ? c.empresa_id === empresa.id : empresaLiberada(ctx.permissoes, c.empresa_id ?? null)) &&
      (!periodo || (fimDoCalculo(c) >= periodo.de && inicioDoCalculo(c) <= periodo.ate)),
  );
  const ler = calculos.slice(0, MAX_CALCULOS_LIDOS);
  const detalhes = ler.length ? await ctx.fonte.detalhes(ler.map((c) => c.id)) : new Map<string, DetalheXml | null>();
  const nomes = new Map(todas.map((x) => [x.id, x.apelido]));
  return {
    liberadas,
    empresa,
    periodo,
    lista: ler.map((calculo) => ({ calculo, detalhe: detalhes.get(calculo.id) ?? null })),
    naoLidos: calculos.length - ler.length,
    nomeDaEmpresa: (id) => (id ? (nomes.get(id) ?? "empresa") : "sem empresa"),
  };
}

const dentroDoPeriodo = (p: Periodo | null) => (n: NotaDoPainel) => !p || (n.data >= p.de && n.data <= p.ate);

function avisosDaCarga(c: Carga): string[] {
  const avisos: string[] = [];
  if (c.naoLidos > 0)
    avisos.push(`Lemos os ${MAX_CALCULOS_LIDOS} cálculos mais recentes do período; ${c.naoLidos} mais antigos ficaram de fora. Peça um período menor (um mês) para ver tudo.`);
  return avisos;
}

const transparenciaDaConta = (ctx: ContextoConta) => ({
  ...transparencia(dataDoCalculo(hoje(ctx))),
  observacao:
    "Valores guardados no histórico, com a calculadora e a tabela de alíquotas da hora de cada cálculo (veja versaoAliquotas em cada nota). Nada foi recalculado agora.",
});

// ---------------------------------------------------------------------------
// listar_empresas
// ---------------------------------------------------------------------------

export async function listarEmpresas(_entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "listar_empresas")) return semPermissao("listar_empresas");
  const todas = await ctx.fonte.empresas();
  const liberadas = todas.filter((x) => empresaLiberada(ctx.permissoes, x.id));
  return {
    ok: true as const,
    empresas: liberadas.map((x) => ({
      id: x.id,
      nome: x.apelido,
      rotulo: rotuloEmpresa(x),
      cnpj: x.cnpj,
      razaoSocial: x.razao_social,
      uf: x.uf,
      municipio: x.municipio,
      regime: x.regime,
    })),
    escondidas: todas.length - liberadas.length,
    observacao:
      todas.length > liberadas.length
        ? `A pessoa liberou só algumas empresas para assistentes (${ONDE_MUDAR}).`
        : "Use o nome ou o id da empresa no campo empresa das outras ferramentas. Sem empresa, a resposta junta todas as liberadas.",
  };
}

// ---------------------------------------------------------------------------
// consultar_notas_fiscais
// ---------------------------------------------------------------------------

export async function consultarNotasFiscais(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "consultar_notas_fiscais")) return semPermissao("consultar_notas_fiscais");
  const e = ehObjeto(entrada) ? entrada : {};
  const carga = await carregar(ctx, e);
  if ("ok" in carga) return carga;
  const busca = normalizar(texto(e.busca, 80));
  const numero = texto(e.numero, 20).replace(/^0+/, "");
  const chave = texto(e.chave, 60).replace(/\s/g, "");
  const porPagina = Math.min(MAX_NOTAS_POR_PAGINA, Math.max(1, Number.isInteger(e.porPagina) ? (e.porPagina as number) : 10));
  const pagina = Math.max(1, Number.isInteger(e.pagina) ? (e.pagina as number) : 1);
  const itens = e.incluirItens !== false;

  const painel = notasDoPainel(carga.lista);
  const empresaDoCalculo = new Map(carga.lista.map(({ calculo }) => [calculo.id, calculo.empresa_id ?? null]));
  const achadas = painel.notas
    .filter(dentroDoPeriodo(carga.periodo))
    .filter((n) => !chave || n.chave === chave)
    .filter((n) => !numero || n.numero.replace(/^0+/, "") === numero)
    .filter((n) => !busca || n.itens.some((i) => normalizar(i.descricao).includes(busca) || i.ncm.includes(busca)))
    .sort((a, b) => b.data.localeCompare(a.data) || b.numero.localeCompare(a.numero));
  const pedaco = achadas.slice((pagina - 1) * porPagina, pagina * porPagina);

  return {
    ok: true as const,
    filtro: { empresa: carga.empresa?.apelido ?? "todas as liberadas", periodo: carga.periodo?.rotulo ?? "tudo", busca: busca || null },
    total: achadas.length,
    pagina,
    paginas: Math.max(1, Math.ceil(achadas.length / porPagina)),
    notas: pedaco.map((n) => ({
      empresa: carga.nomeDaEmpresa(empresaDoCalculo.get(n.calculoId)),
      chave: n.chave.includes(":") ? null : n.chave,
      modelo: n.modelo,
      numero: n.numero,
      serie: n.serie,
      data: n.data,
      baseCentavos: n.baseCentavos,
      cbsCentavos: n.cbsCentavos,
      ibsCentavos: n.ibsCentavos,
      itensCalculados: n.itensCalculados,
      itensNaoCalculados: n.itensNaoCalculados,
      classificacao: n.rascunho ? "rascunho: há classificação sugerida pelo site e ainda não confirmada" : "da nota ou confirmada pela pessoa",
      calculoId: n.calculoId,
      calculadoEm: n.calculadoEm,
      versaoCalculadora: n.versaoMotor,
      versaoAliquotas: n.versaoAliquotas,
      ...(itens
        ? {
            itens: n.itens.map((i) => ({
              numero: i.numero,
              descricao: i.descricao,
              codigo: i.ncm,
              cClassTrib: i.classificacao,
              calculado: i.ok,
              ...(i.ok ? { baseCentavos: i.baseCentavos, cbsCentavos: i.cbsCentavos, ibsCentavos: i.ibsCentavos } : { motivo: i.mensagem ?? "não calculado" }),
            })),
          }
        : {}),
    })),
    avisos: [
      ...avisosDaCarga(carga),
      ...(painel.substituidas ? [`${painel.substituidas} versões antigas de notas recalculadas depois ficaram de fora (vale o cálculo mais recente).`] : []),
      ...(painel.semDetalhe.length ? [`${painel.semDetalhe.length} cálculos grandes foram guardados só com os totais e não aparecem nota a nota.`] : []),
    ],
    unidades: "Valores em centavos de real (100 = R$ 1,00).",
    verNoSite: `${URL_PUBLICA}/conta/historico`,
    transparencia: transparenciaDaConta(ctx),
  };
}

// ---------------------------------------------------------------------------
// apurar_periodo
// ---------------------------------------------------------------------------

export async function apurarPeriodo(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "apurar_periodo")) return semPermissao("apurar_periodo");
  const e = ehObjeto(entrada) ? entrada : {};
  if (!texto(e.mes) && !texto(e.de) && !texto(e.ate)) return erro("PERIODO_OBRIGATORIO", "Diga o mês (mes: AAAA-MM) ou o período (de e ate).");
  const carga = await carregar(ctx, e);
  if ("ok" in carga) return carga;
  const painel = notasDoPainel(carga.lista);
  const notas = painel.notas.filter(dentroDoPeriodo(carga.periodo));
  const meses = resumoPorMes(notas);
  const total = meses.reduce(
    (s, m) => ({ notas: s.notas + m.notas, base: s.base + m.baseCentavos, cbs: s.cbs + m.cbsCentavos, ibs: s.ibs + m.ibsCentavos, nao: s.nao + m.itensNaoCalculados }),
    { notas: 0, base: 0, cbs: 0, ibs: 0, nao: 0 },
  );
  const versoes = [...new Set(notas.map((n) => n.versaoAliquotas))].sort();
  return {
    ok: true as const,
    filtro: { empresa: carga.empresa?.apelido ?? "todas as liberadas", periodo: carga.periodo!.rotulo },
    total: {
      notas: total.notas,
      baseCentavos: total.base,
      cbsCentavos: total.cbs,
      ibsCentavos: total.ibs,
      totalCentavos: total.cbs + total.ibs,
      itensNaoCalculados: total.nao,
    },
    porMes: meses.map((m) => ({
      mes: m.mes,
      rotulo: m.rotulo,
      notas: m.notas,
      notasRascunho: m.notasRascunho,
      baseCentavos: m.baseCentavos,
      cbsCentavos: m.cbsCentavos,
      ibsCentavos: m.ibsCentavos,
      totalCentavos: m.totalCentavos,
      cargaPercentual: m.cargaPercentual === null ? null : Number(m.cargaPercentual.toFixed(2)),
      itensNaoCalculados: m.itensNaoCalculados,
      oQueMaisPesou: produtosDoMes(notas, m.mes)
        .slice(0, 10)
        .map((p) => ({ descricao: p.descricao, codigo: p.ncm, cClassTrib: p.classificacoes, totalCentavos: p.totalCentavos, participacao: p.participacao === null ? null : Number(p.participacao.toFixed(1)) })),
    })),
    tabelasDeAliquotasUsadas: versoes,
    avisos: [
      ...avisosDaCarga(carga),
      ...(versoes.some((v) => v !== VERSAO_TABELA) ? [`Parte das notas foi calculada com uma tabela de alíquotas antiga (atual: ${VERSAO_TABELA}). Veja identificar_divergencias.`] : []),
      ...(meses.some((m) => m.notasRascunho > 0) ? ["Há notas com classificação sugerida pelo site e ainda não confirmada: o total é um rascunho."] : []),
      ...(total.nao > 0 ? [`${total.nao} itens não foram calculados e estão fora da soma.`] : []),
      ...(notas.length === 0 ? ["Nenhuma nota guardada neste período. A pessoa importa os XMLs no site ou manda pelo importar_xml."] : []),
    ],
    limitacoes: [
      "Soma o imposto das VENDAS (débito) guardadas no histórico. Créditos das compras não entram.",
      "A mesma nota em mais de um cálculo entra uma vez (vale o cálculo mais recente).",
      "carga = (CBS + IBS) ÷ base dos itens calculados; é só uma divisão dos números da calculadora.",
    ],
    unidades: "Valores em centavos de real (100 = R$ 1,00).",
    verNoSite: `${URL_PUBLICA}/conta/painel`,
    aviso: AVISO_SIMULACAO,
    transparencia: transparenciaDaConta(ctx),
  };
}

// ---------------------------------------------------------------------------
// identificar_divergencias
// ---------------------------------------------------------------------------

type Achado = { tipo: string; gravidade: "atencao" | "informacao"; titulo: string; quantidade: number; exemplos: string[]; comoResolver: string };

/** Os achados de divergência de uma carga (usado por identificar_divergencias e acompanhar_pendencias). */
function achadosDaCarga(carga: Carga): { achados: Achado[]; notas: NotaDoPainel[] } {
  const painel = notasDoPainel(carga.lista);
  const notas = painel.notas.filter(dentroDoPeriodo(carga.periodo));
  const achados: Achado[] = [];
  const rotuloNota = (n: NotaDoPainel) => `${n.modelo || "nota"} ${n.numero || "?"} de ${n.data.split("-").reverse().join("/")}`;

  // 1. Itens que a calculadora não calculou (agrupados pelo motivo).
  const porMotivo = new Map<string, string[]>();
  for (const n of notas)
    for (const i of n.itens)
      if (!i.ok) {
        const motivo = (i.mensagem ?? "Motivo não informado.").replace(/ e data \d{4}-\d{2}-\d{2}/g, "");
        porMotivo.set(motivo, [...(porMotivo.get(motivo) ?? []), `${rotuloNota(n)}, item ${i.numero} (${i.descricao})`]);
      }
  for (const [motivo, lista] of porMotivo)
    achados.push({
      tipo: "item_nao_calculado",
      gravidade: "atencao",
      titulo: `Item não calculado: ${motivo}`,
      quantidade: lista.length,
      exemplos: lista.slice(0, 5),
      comoResolver: "Confira o NCM/NBS e a classificação (cClassTrib) do item e recalcule no site. Esses itens estão fora das somas.",
    });

  // 2. Classificação sugerida pelo site e não confirmada.
  const rascunhos = notas.filter((n) => n.rascunho);
  if (rascunhos.length)
    achados.push({
      tipo: "classificacao_nao_confirmada",
      gravidade: "atencao",
      titulo: "Notas com classificação sugerida pelo site e ainda não confirmada",
      quantidade: rascunhos.length,
      exemplos: rascunhos.slice(0, 5).map(rotuloNota),
      comoResolver: `Abrir o cálculo no histórico (${URL_PUBLICA}/conta/historico), conferir as classificações e marcar "conferi e confirmo".`,
    });

  // 3. Item na tributação padrão (000001) cujo código tem classificação com redução.
  const padrao = new Map<string, string[]>();
  for (const n of notas)
    for (const i of n.itens) if (i.classificacao === SUGESTAO_PADRAO && i.ncm) padrao.set(i.ncm, [...(padrao.get(i.ncm) ?? []), `${rotuloNota(n)}, item ${i.numero} (${i.descricao})`]);
  const especiais = especiaisPorCodigo([...padrao.keys()]);
  for (const [codigo, lista] of padrao) {
    const opcoes = especiais[codigo]?.especiais ?? [];
    if (!opcoes.length) continue;
    achados.push({
      tipo: "pode_ter_reducao",
      gravidade: "informacao",
      titulo: `Código ${codigo} calculado sem redução (000001), mas existe classificação especial para ele`,
      quantidade: lista.length,
      exemplos: [...lista.slice(0, 3), `Opções: ${opcoes.slice(0, 4).map((o) => `${o.cClassTrib} (${o.descricao})`).join("; ")}`],
      comoResolver: "Não é erro certo: a redução depende de condições da lei. Use consultar_legislacao com o cClassTrib e confirme com o contador antes de trocar.",
    });
  }

  // 4. Calculado com tabela de alíquotas diferente da atual.
  const antigas = carga.lista.filter(({ calculo }) => feitoComOutraTabela(calculo, VERSAO_TABELA));
  if (antigas.length)
    achados.push({
      tipo: "aliquota_antiga",
      gravidade: "atencao",
      titulo: `Cálculos feitos com uma tabela de alíquotas antiga (atual: ${VERSAO_TABELA})`,
      quantidade: antigas.length,
      exemplos: antigas.slice(0, 5).map(({ calculo }) => `${calculo.titulo} (tabela ${calculo.versao_tabela_aliquotas})`),
      comoResolver: "Recalcular essas notas no site (importar de novo os XMLs) para usar as alíquotas atuais.",
    });

  // 5. Notas que a importação deixou de fora, pendências e números faltando na sequência.
  const meses = carga.periodo?.mes ? [carga.periodo.mes] : [...new Set(notas.map((n) => n.mes))].sort();
  const vistos = new Set<string>();
  for (const mes of meses)
    for (const c of coberturaDoMes(carga.lista, painel, mes).porCalculo) {
      if (vistos.has(c.calculoId)) continue;
      vistos.add(c.calculoId);
      for (const f of c.fora)
        achados.push({ tipo: "nota_fora", gravidade: "informacao", titulo: `Notas deixadas de fora na importação: ${f.nome}`, quantidade: f.quantidade, exemplos: f.numeros.slice(0, 5), comoResolver: "Normal para canceladas ou repetidas. Se a nota deveria entrar, importe de novo com o XML certo." });
      for (const p of c.pendencias)
        achados.push({ tipo: "pendencia", gravidade: "atencao", titulo: p.explicacao, quantidade: p.quantidade, exemplos: [c.titulo], comoResolver: "Conferir no site o cálculo citado." });
      for (const l of c.lacunas)
        achados.push({
          tipo: "numeracao_com_falta",
          gravidade: "atencao",
          titulo: `${l.modelo} série ${l.serie}: ${l.faltando} números faltando na sequência`,
          quantidade: l.faltando,
          exemplos: l.exemplos.slice(0, 5),
          comoResolver: "Pode ser nota não importada (falta o XML) ou número inutilizado. Confira no emissor e importe o que faltar.",
        });
    }

  // 6. Cálculos guardados só com totais.
  if (painel.semDetalhe.length)
    achados.push({
      tipo: "sem_detalhe",
      gravidade: "informacao",
      titulo: "Cálculos grandes guardados só com os totais (não dá para conferir nota a nota)",
      quantidade: painel.semDetalhe.length,
      exemplos: painel.semDetalhe.slice(0, 5).map((c) => c.titulo),
      comoResolver: "Importar em partes menores no site para ter o detalhe por nota.",
    });

  return { achados, notas };
}

export async function identificarDivergencias(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "identificar_divergencias")) return semPermissao("identificar_divergencias");
  const e = ehObjeto(entrada) ? entrada : {};
  const carga = await carregar(ctx, e);
  if ("ok" in carga) return carga;
  const { achados, notas } = achadosDaCarga(carga);
  const atencao = achados.filter((a) => a.gravidade === "atencao").length;
  return {
    ok: true as const,
    filtro: { empresa: carga.empresa?.apelido ?? "todas as liberadas", periodo: carga.periodo?.rotulo ?? "tudo" },
    notasConferidas: notas.length,
    resumo: achados.length === 0 ? "Nada a apontar nas notas guardadas deste período." : `${achados.length} pontos para conferir (${atencao} pedem atenção).`,
    achados,
    avisos: avisosDaCarga(carga),
    observacao: "Só aponta: nada foi mudado na conta. As correções são feitas pela pessoa no site.",
    verNoSite: `${URL_PUBLICA}/conta/painel`,
    transparencia: transparenciaDaConta(ctx),
  };
}

// ---------------------------------------------------------------------------
// gerar_relatorio
// ---------------------------------------------------------------------------

export async function gerarRelatorio(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "gerar_relatorio")) return semPermissao("gerar_relatorio");
  const e = ehObjeto(entrada) ? entrada : {};
  const mes = texto(e.mes, 10);
  if (!MES.test(mes)) return erro("MES_OBRIGATORIO", "Diga o mês do relatório (mes: AAAA-MM, por exemplo 2027-03).");
  const carga = await carregar(ctx, { empresa: e.empresa, mes });
  if ("ok" in carga) return carga;
  const painel = notasDoPainel(carga.lista);
  const doMes = painel.notas.filter((n) => n.mes === mes);
  if (doMes.length === 0) return erro("SEM_NOTAS", `Nenhuma nota guardada em ${nomeDoMes(mes)}${carga.empresa ? ` para ${carga.empresa.apelido}` : ""}.`);
  const csv = planilhaDoMes(doMes, mes);
  const r = resumoPorMes(doMes)[0];
  const nomeArquivo = `painel-${mes}${carga.empresa ? `-${normalizar(carga.empresa.apelido).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}` : ""}.csv`;
  const grande = new TextEncoder().encode(csv).length > MAX_BYTES_PLANILHA;
  return {
    ok: true as const,
    filtro: { empresa: carga.empresa?.apelido ?? "todas as liberadas", mes: nomeDoMes(mes) },
    resumo: { notas: r.notas, baseCentavos: r.baseCentavos, cbsCentavos: r.cbsCentavos, ibsCentavos: r.ibsCentavos, totalCentavos: r.totalCentavos, notasRascunho: r.notasRascunho },
    planilha: grande
      ? { nomeArquivo, formato: "CSV (Excel em português: separador ;)", conteudo: null, motivo: "A planilha é grande demais para a conversa. Baixe no site." }
      : { nomeArquivo, formato: "CSV (Excel em português: separador ;)", conteudo: csv.replace(/^﻿/, "") },
    comoUsar: "Entregue o conteúdo como arquivo .csv para a pessoa (ou mostre a tabela). O PDF com memória de cálculo sai no site.",
    verNoSite: `${URL_PUBLICA}/conta/painel`,
    avisos: avisosDaCarga(carga),
    aviso: AVISO_SIMULACAO,
    transparencia: transparenciaDaConta(ctx),
  };
}

// ---------------------------------------------------------------------------
// importar_xml
// ---------------------------------------------------------------------------

type XmlsProcessados = {
  empresa: EmpresaSalva | null;
  lidas: NotaLida[];
  comClassificacao: NotaLida[];
  calculadas: ReturnType<typeof juntarResultado>[];
  preparo: ReturnType<typeof prepararAnalise>;
  naoLidos: { arquivo: string; motivo: string }[];
  versao: ReturnType<typeof versaoDoLote>;
  premissas: ReturnType<typeof resumirPremissas>;
  cobertura: ReturnType<typeof resumirCobertura>;
};

/**
 * Lê e calcula os XMLs mandados na conversa (importar_xml, conciliar_notas e pedir_aprovacao).
 * O XML fica só na memória: não é guardado nem vai para log.
 */
async function processarXmls(e: Objeto, ctx: ContextoConta): Promise<XmlsProcessados | ErroFerramenta> {
  if (!Array.isArray(e.arquivos) || e.arquivos.length === 0) return erro("SEM_ARQUIVOS", "Mande os XMLs em arquivos: [{ nome, xml }].");
  if (e.arquivos.length > MAX_ARQUIVOS_XML) return erro("ARQUIVOS_DEMAIS", `Mande no máximo ${MAX_ARQUIVOS_XML} XMLs por vez. Para mais, use a importação do site (aceita .zip).`);
  let bytes = 0;
  const arquivos: { nome: string; xml: string }[] = [];
  for (const [i, a] of e.arquivos.entries()) {
    if (!ehObjeto(a) || typeof a.xml !== "string" || !a.xml.trim()) return erro("ARQUIVO_INVALIDO", `O arquivo ${i + 1} não tem o texto do XML (campo xml).`);
    bytes += a.xml.length;
    arquivos.push({ nome: texto(a.nome, 80).replace(/[^\w.\- ]/g, "") || `nota-${i + 1}.xml`, xml: a.xml });
  }
  if (bytes > MAX_BYTES_XML) return erro("XML_GRANDE_DEMAIS", "Os XMLs juntos passam de 2,5 MB. Mande menos notas por vez ou use a importação do site.");
  if (arquivos.some((a) => xmlSuspeito(a.xml))) return erro("XML_RECUSADO", "Um dos arquivos tem DOCTYPE/ENTITY, que nota fiscal não tem. Por segurança, não lemos.");

  // Mesma regra de quem pode importar da tela do site (fase de testes: conta logada pode).
  const acesso = await ctx.acessoImportacao();
  if (acesso.status !== 200) return erro("IMPORTACAO_INDISPONIVEL", acesso.mensagem, `Situação: ${acesso.situacao}.`);
  const limite = Math.min(acesso.limiteNotas, MAX_ARQUIVOS_XML);

  let empresa: EmpresaSalva | null = null;
  const pedida = texto(e.empresa, 80);
  if (pedida) {
    const liberadas = (await ctx.fonte.empresas()).filter((x) => empresaLiberada(ctx.permissoes, x.id));
    empresa = acharEmpresa(liberadas, pedida);
    if (!empresa) return erro("EMPRESA_NAO_ENCONTRADA", `Não achamos a empresa "${pedida}" entre as liberadas para assistentes.`, "Use listar_empresas.");
  }

  // 1. Ler (no servidor, só na memória: o XML não é guardado nem vai para log).
  const lidas: NotaLida[] = [];
  const naoLidos: { arquivo: string; motivo: string }[] = [];
  for (const a of arquivos) {
    const r = lerNota(a.nome, a.xml);
    if (r.ok) lidas.push(r.nota);
    else naoLidos.push({ arquivo: r.arquivo, motivo: r.motivo });
  }
  if (lidas.length === 0) return erro("NENHUMA_NOTA_LIDA", "Nenhum arquivo virou nota.", naoLidos.map((n) => `${n.arquivo}: ${n.motivo}`).join(" | "));

  // 2. Preparar (repetidas, canceladas, de outra empresa) e carimbar as classificações.
  const preparo = prepararAnalise({
    lidas,
    escopo: { empresa: empresa?.cnpj ?? null, periodo: "todos" },
    limiteNotas: limite,
    arquivosNaoLidos: naoLidos.length,
  });
  // Item sem cClassTrib na nota: usa a sugestão padrão (000001) e fica marcado como SUGERIDO.
  const comClassificacao = aplicarClassificacoes(preparo.aceitas, () => SUGESTAO_PADRAO, false);
  const calculadas = comClassificacao.map((n, idx) => {
    const pedido = pedidoDaNota(n, idx);
    return juntarResultado(n, pedido.itens.length > 0 ? calcularNota(pedido) : null);
  });
  const versao = versaoDoLote();
  const premissas = resumirPremissas(comClassificacao, 1, null);
  const cobertura = resumirCobertura(preparo);
  return { empresa, lidas, comClassificacao, calculadas, preparo, naoLidos, versao, premissas, cobertura };
}

/** O cálculo pronto para o histórico, marcado como feito por assistente. */
function novoCalculoDe(p: XmlsProcessados): NovoCalculo | null {
  const novo = calculoLote({
    notas: p.calculadas,
    lidas: p.comClassificacao,
    ...p.versao,
    premissas: p.premissas,
    cobertura: { ...p.cobertura, ...(p.empresa ? { empresa: p.empresa.apelido } : {}) },
  });
  if (!novo) return null;
  novo.titulo = `Assistente de IA · ${novo.titulo}`.slice(0, 200);
  novo.empresa_id = p.empresa?.id ?? null;
  return novo;
}

export async function importarXml(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "importar_xml")) return semPermissao("importar_xml");
  const e = ehObjeto(entrada) ? entrada : {};
  const querGuardar = e.guardar === true;
  if (querGuardar && !ctx.permissoes.guardar)
    return erro(
      "GUARDAR_DESLIGADO",
      "A pessoa não liberou assistentes para guardar direto no histórico.",
      `Chame de novo com guardar: false para só calcular, ou use pedir_aprovacao (acao: guardar_importacao): a pessoa aprova no site. Ela também pode ligar "pode guardar no histórico" em ${ONDE_MUDAR}.`,
    );
  const p = await processarXmls(e, ctx);
  if ("ok" in p) return p;
  const { empresa, lidas, comClassificacao, calculadas, preparo, naoLidos, premissas } = p;
  if (querGuardar && !empresaLiberada(ctx.permissoes, empresa?.id ?? null))
    return erro("EMPRESA_OBRIGATORIA", "Para guardar, diga em qual empresa liberada (campo empresa).");
  const totais = calculadas.reduce(
    (s, n) => ({ base: s.base + n.totais.baseCentavos, cbs: s.cbs + n.totais.cbsCentavos, ibs: s.ibs + n.totais.ibsCentavos, ok: s.ok + n.totais.itensCalculados, nao: s.nao + n.totais.itensComErro }),
    { base: 0, cbs: 0, ibs: 0, ok: 0, nao: 0 },
  );

  // 3. Guardar (só com permissão + pedido explícito).
  let guardado: { calculoId: string; verNoSite: string } | null = null;
  if (querGuardar && calculadas.length > 0) {
    const novo = novoCalculoDe(p);
    if (novo) {
      try {
        const { id } = await ctx.fonte.guardar(novo);
        guardado = { calculoId: id, verNoSite: `${URL_PUBLICA}/conta/historico` };
      } catch (falha) {
        const motivo = falha instanceof Error && falha.message.startsWith("O histórico") ? falha.message : "Não deu para guardar agora. O cálculo abaixo continua valendo; tente guardar de novo depois.";
        return erro("GUARDAR_FALHOU", motivo);
      }
    }
  }

  const aviso = empresa ? avisoEmitenteDiferente(empresa, lidas[0]?.emitente ?? null) : null;
  return {
    ok: true as const,
    notas: calculadas.map((n, i) => {
      const l = comClassificacao[i];
      return {
        chave: l.chave,
        modelo: l.modelo,
        numero: l.numero,
        serie: l.serie,
        data: l.data,
        uf: l.uf,
        municipio: l.municipio,
        baseCentavos: n.totais.baseCentavos,
        cbsCentavos: n.totais.cbsCentavos,
        ibsCentavos: n.totais.ibsCentavos,
        itens: n.itens.map((it) => {
          const li = l.itens.find((x) => x.numero === it.numero);
          return {
            numero: it.numero,
            descricao: li?.descricao ?? "",
            codigo: li?.nbs ?? li?.ncm ?? "",
            cClassTrib: li?.classificacaoUsada ?? null,
            origemClassificacao: li?.origemClassificacao === "sugerida" ? "sugerida pelo site (000001), NÃO confirmada" : (li?.origemClassificacao ?? null),
            baseVeioDe: li?.origemBase === "estimada" ? "estimada pela soma dos valores do item" : "da nota",
            calculado: it.ok,
            ...(it.ok ? { baseCentavos: it.baseCentavos, cbsCentavos: it.cbsCentavos, ibsCentavos: it.ibsCentavos } : { motivo: it.mensagem }),
          };
        }),
      };
    }),
    totais: { notas: calculadas.length, baseCentavos: totais.base, cbsCentavos: totais.cbs, ibsCentavos: totais.ibs, totalCentavos: totais.cbs + totais.ibs, itensCalculados: totais.ok, itensNaoCalculados: totais.nao },
    premissas: {
      itensComClassificacaoDaNota: premissas.itensDaNota,
      itensComClassificacaoSugerida: premissas.itensSugeridos,
      itensComBaseEstimada: premissas.itensBaseEstimada,
      explicacao:
        premissas.itensSugeridos > 0
          ? "Itens sem cClassTrib na nota foram calculados como tributação integral (000001), sem redução. É um RASCUNHO: a pessoa precisa conferir e confirmar a classificação no site."
          : "Todas as classificações vieram da própria nota.",
    },
    foraDoCalculo: preparo.fora.map((f) => ({ arquivo: f.arquivo, numero: f.numero, motivo: f.explicacao })),
    naoLidos,
    pendencias: preparo.pendencias.map((p) => p.explicacao),
    guardado,
    observacao: guardado
      ? "Guardado no histórico da conta, marcado como feito por assistente de IA."
      : querGuardar
        ? "Nada foi guardado (nenhuma nota calculada)."
        : "Só calculado: nada foi guardado na conta.",
    avisos: [...(aviso ? [aviso] : []), ...(preparo.parcial ? ["A soma pode não representar o período inteiro (veja foraDoCalculo e pendencias)."] : [])],
    unidades: "Valores em centavos de real (100 = R$ 1,00).",
    aviso: AVISO_SIMULACAO,
    transparencia: transparencia(dataDoCalculo(lidas[0]?.data)),
  };
}

// ---------------------------------------------------------------------------
// conciliar_notas (T69)
// ---------------------------------------------------------------------------

/** Notas listadas uma a uma na resposta (as outras entram só na contagem). */
export const MAX_NOTAS_CONCILIADAS = 30;

export async function conciliarNotas(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "conciliar_notas")) return semPermissao("conciliar_notas");
  const e = ehObjeto(entrada) ? entrada : {};
  let notas: NotaParaConciliar[];
  let filtro: { empresa: string; periodo: string; origem: string };
  const avisos: string[] = [];
  if (Array.isArray(e.arquivos)) {
    const p = await processarXmls(e, ctx);
    if ("ok" in p) return p;
    notas = p.calculadas.map((n, i) => {
      const l = p.comClassificacao[i];
      return {
        chave: l.chave,
        modelo: l.modelo,
        numero: l.numero,
        data: l.data,
        itens: n.itens.map((it) => {
          const li = l.itens.find((x) => x.numero === it.numero);
          return {
            numero: it.numero,
            descricao: li?.descricao ?? "",
            classificacao: li?.classificacaoUsada ?? li?.cClassTrib ?? "",
            ok: it.ok,
            cbsCentavos: it.ok ? (it.cbsCentavos ?? 0) : 0,
            ibsCentavos: it.ok ? (it.ibsCentavos ?? 0) : 0,
            ...(li?.destacado ? { destacado: li.destacado } : {}),
          };
        }),
      };
    });
    filtro = { empresa: p.empresa?.apelido ?? "não informada", periodo: "XMLs enviados na conversa", origem: "conversa (nada foi guardado)" };
  } else {
    const carga = await carregar(ctx, e);
    if ("ok" in carga) return carga;
    const painel = notasDoPainel(carga.lista);
    notas = painel.notas.filter(dentroDoPeriodo(carga.periodo)).map((n) => ({ chave: n.chave, modelo: n.modelo, numero: n.numero, data: n.data, itens: n.itens }));
    filtro = { empresa: carga.empresa?.apelido ?? "todas as liberadas", periodo: carga.periodo?.rotulo ?? "tudo", origem: "histórico da conta" };
    avisos.push(...avisosDaCarga(carga));
  }
  const r = conciliar(notas);
  const importantes = r.notas.filter((n) => n.situacao === "diferente" || n.situacao === "nao_calculado");
  const listadas = [...importantes, ...r.notas.filter((n) => n.situacao === "confere")].slice(0, MAX_NOTAS_CONCILIADAS);
  if (r.contagem.sem_destaque > 0)
    avisos.push(
      `${r.contagem.sem_destaque} notas sem os valores de CBS e IBS destacados. Notas guardadas antes da conciliação (10/12/2026) não têm esse dado: importe os XMLs de novo para conciliar.`,
    );
  const resumo =
    r.comparado.itens === 0
      ? r.contagem.ano_de_teste > 0
        ? "Nenhuma nota de 01/03/2027 em diante para comparar. As anteriores usam as alíquotas de teste e não são comparadas."
        : "Nenhum item com CBS e IBS destacados na nota para comparar."
      : r.contagem.diferente === 0
        ? `As ${r.contagem.confere} notas comparadas conferem com a calculadora.`
        : `${r.contagem.diferente} de ${r.contagem.diferente + r.contagem.confere} notas comparadas têm valor destacado diferente do calculado.`;
  return {
    ok: true as const,
    filtro,
    resumo,
    contagem: r.contagem,
    comparado: {
      itens: r.comparado.itens,
      destacadoNaNota: r.comparado.destacado,
      calculado: r.comparado.calculado,
      diferenca: r.comparado.diferenca,
      explicacao: "diferenca = calculado − destacado na nota (positivo: a calculadora deu mais que a nota). Só itens de notas de 2027 com os dois valores.",
    },
    anoDeTeste: r.contagem.ano_de_teste ? { notas: r.contagem.ano_de_teste, destacadoNaNota: r.destacadoAnoDeTeste, explicacao: EXPLICACAO_SITUACAO.ano_de_teste } : null,
    notas: listadas.map((n) => ({
      ...n,
      itens: n.itens.filter((i) => i.situacao === "diferente" || i.situacao === "nao_calculado" || n.situacao === "confere"),
    })),
    notasNaoListadas: r.notas.length - listadas.length,
    situacoes: EXPLICACAO_SITUACAO,
    avisos,
    observacao: "Só compara: nada foi mudado na conta nem na nota. Corrigir a nota é com o emissor e o contador.",
    unidades: "Valores em centavos de real (100 = R$ 1,00).",
    aviso: AVISO_SIMULACAO,
    transparencia: transparenciaDaConta(ctx),
  };
}

// ---------------------------------------------------------------------------
// acompanhar_pendencias (T69)
// ---------------------------------------------------------------------------

export type Pendencia = {
  empresa: string;
  prioridade: "alta" | "media" | "baixa";
  tipo: string;
  titulo: string;
  quantidade: number;
  exemplos: string[];
  comoResolver: string;
  ondeResolver: string;
};

/** Empresas olhadas de uma vez (cada uma lê até MAX_CALCULOS_LIDOS cálculos). */
export const MAX_EMPRESAS_PENDENCIAS = 10;
const PESO = { alta: 0, media: 1, baixa: 2 } as const;

/** Lê empresas e cálculos uma vez só, mesmo chamando carregar() para várias empresas. */
function comMemoria(ctx: ContextoConta): ContextoConta {
  let empresas: Promise<EmpresaSalva[]> | null = null;
  let calculos: Promise<CalculoSalvo[]> | null = null;
  const fonte: FonteDaConta = {
    ...ctx.fonte,
    empresas: () => (empresas ??= ctx.fonte.empresas()),
    calculosXml: () => (calculos ??= ctx.fonte.calculosXml()),
  };
  return { ...ctx, fonte };
}

export async function acompanharPendencias(entrada: unknown, ctx0: ContextoConta) {
  if (!podeUsar(ctx0.permissoes, "acompanhar_pendencias")) return semPermissao("acompanhar_pendencias");
  const ctx = comMemoria(ctx0);
  const e = ehObjeto(entrada) ? entrada : {};
  const mesAtual = hoje(ctx).slice(0, 7);
  // Sem período: os 3 últimos meses (o atual e os 2 anteriores).
  const pedidoPeriodo = texto(e.mes) || texto(e.de) || texto(e.ate) ? { mes: e.mes, de: e.de, ate: e.ate } : { de: somarMeses(mesAtual, -2), ate: mesAtual };
  const periodo = lerPeriodo(pedidoPeriodo);
  if (periodo && "ok" in periodo) return periodo;

  const liberadas = (await ctx.fonte.empresas()).filter((x) => empresaLiberada(ctx.permissoes, x.id));
  const pedida = texto(e.empresa, 80);
  let alvo: (EmpresaSalva | null)[];
  if (pedida) {
    const achada = acharEmpresa(liberadas, pedida);
    if (!achada) return erro("EMPRESA_NAO_ENCONTRADA", `Não achamos a empresa "${pedida}" entre as liberadas para assistentes.`, "Use listar_empresas.");
    alvo = [achada];
  } else alvo = liberadas.length ? liberadas.slice(0, MAX_EMPRESAS_PENDENCIAS) : [null];

  const pendencias: Pendencia[] = [];
  const avisos: string[] = [];
  if (!pedida && liberadas.length > MAX_EMPRESAS_PENDENCIAS)
    avisos.push(`Olhamos as ${MAX_EMPRESAS_PENDENCIAS} primeiras empresas. Peça uma empresa por vez para ver as outras.`);
  const todos = await ctx.fonte.calculosXml();

  for (const emp of alvo) {
    const carga = await carregar(ctx, { ...pedidoPeriodo, ...(emp ? { empresa: emp.id } : {}) });
    if ("ok" in carga) return carga;
    const nome = emp?.apelido ?? "todas as liberadas";
    avisos.push(...avisosDaCarga(carga).map((a) => `${nome}: ${a}`));
    const { achados, notas } = achadosDaCarga(carga);
    for (const a of achados)
      pendencias.push({
        empresa: nome,
        prioridade: a.gravidade === "atencao" ? "media" : "baixa",
        tipo: a.tipo,
        titulo: a.titulo,
        quantidade: a.quantidade,
        exemplos: a.exemplos,
        comoResolver: a.comoResolver,
        ondeResolver: `${URL_PUBLICA}/conta/historico`,
      });

    const c = conciliar(notas.map((n) => ({ chave: n.chave, modelo: n.modelo, numero: n.numero, data: n.data, itens: n.itens })));
    if (c.contagem.diferente > 0)
      pendencias.push({
        empresa: nome,
        prioridade: "alta",
        tipo: "conciliacao_diferente",
        titulo: "CBS/IBS destacado na nota diferente do calculado",
        quantidade: c.contagem.diferente,
        exemplos: c.notas.filter((n) => n.situacao === "diferente").slice(0, 5).map((n) => `${n.modelo} ${n.numero} de ${n.data.split("-").reverse().join("/")}`),
        comoResolver: "Veja item por item (peça ao assistente para conciliar as notas) e confira com o contador se a nota precisa de correção.",
        ondeResolver: `${URL_PUBLICA}/conta/historico`,
      });

    // Meses que já terminaram, dentro do período, sem nenhuma nota guardada (só para quem já importou alguma vez).
    const jaImportou = todos.some((x) => (emp ? x.empresa_id === emp.id : true));
    if (jaImportou && carga.periodo) {
      const comNotas = new Set(notas.map((n) => n.mes));
      const vazios: string[] = [];
      for (let m = carga.periodo.de.slice(0, 7); m <= carga.periodo.ate.slice(0, 7) && m < mesAtual && vazios.length < 24; m = somarMeses(m, 1))
        if (!comNotas.has(m)) vazios.push(m);
      if (vazios.length)
        pendencias.push({
          empresa: nome,
          prioridade: "media",
          tipo: "mes_sem_notas",
          titulo: "Mês já fechado sem nenhuma nota guardada",
          quantidade: vazios.length,
          exemplos: vazios.map(nomeDoMes),
          comoResolver: "Se houve vendas, importe os XMLs do mês (no site ou mandando para o assistente). Se não houve, pode ignorar.",
          ondeResolver: `${URL_PUBLICA}/importar`,
        });
    }
  }

  // Pedidos de aprovação esperando a pessoa.
  try {
    const esperando = (await ctx.fonte.aprovacoes()).filter((a) => situacaoAgora(a, ctx.agora) === "pendente" && empresaLiberada(ctx.permissoes, a.empresa_id));
    if (esperando.length)
      pendencias.push({
        empresa: "conta",
        prioridade: "alta",
        tipo: "aprovacao_esperando",
        titulo: "Pedidos do assistente esperando sua aprovação",
        quantidade: esperando.length,
        exemplos: esperando.slice(0, 5).map((a) => `${TITULO_ACAO[a.acao]}: ${a.resumo}`),
        comoResolver: "Abrir o site e aprovar ou recusar cada pedido. Nada é feito sem a aprovação.",
        ondeResolver: `${URL_PUBLICA}/conta/pendencias`,
      });
  } catch {
    avisos.push("Não deu para ler os pedidos de aprovação agora.");
  }

  pendencias.sort((a, b) => PESO[a.prioridade] - PESO[b.prioridade] || b.quantidade - a.quantidade);
  const alta = pendencias.filter((p) => p.prioridade === "alta").length;
  return {
    ok: true as const,
    filtro: { empresa: pedida ? alvo[0]?.apelido : "todas as liberadas", periodo: periodo?.rotulo ?? "tudo" },
    resumo: pendencias.length === 0 ? "Nenhuma pendência no período. Tudo em dia." : `${pendencias.length} pendências (${alta} com prioridade alta).`,
    pendencias,
    avisos,
    observacao: "Lista montada agora a partir do histórico: quando a pessoa resolve no site, a pendência some sozinha. Nada foi mudado na conta.",
    verNoSite: `${URL_PUBLICA}/conta/pendencias`,
    transparencia: transparenciaDaConta(ctx),
  };
}

// ---------------------------------------------------------------------------
// pedir_aprovacao e ver_aprovacoes (T69)
// ---------------------------------------------------------------------------

/** Tamanho máximo do cálculo guardado num pedido (o banco aceita até 2 MB). */
export const MAX_BYTES_PEDIDO = 1_800_000;
const UUID_PEDIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function pedirAprovacao(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "pedir_aprovacao")) return semPermissao("pedir_aprovacao");
  const e = ehObjeto(entrada) ? entrada : {};
  const acao = texto(e.acao, 30);
  let nova: NovaAprovacao;
  if (acao === "guardar_importacao") {
    if (!texto(e.empresa, 80)) return erro("EMPRESA_OBRIGATORIA", "Diga em qual empresa liberada guardar (campo empresa).", "Use listar_empresas.");
    const p = await processarXmls(e, ctx);
    if ("ok" in p) return p;
    const novo = novoCalculoDe(p);
    if (!novo) return erro("NADA_PARA_GUARDAR", "Nenhuma nota foi calculada, então não há o que guardar.");
    if (new TextEncoder().encode(JSON.stringify(novo)).length > MAX_BYTES_PEDIDO)
      return erro("PEDIDO_GRANDE_DEMAIS", "O cálculo é grande demais para um pedido. Mande menos notas por vez ou importe no site.");
    nova = { acao, resumo: resumoGuardar(novo, p.empresa?.apelido ?? null), empresa_id: p.empresa?.id ?? null, dados: { novo } };
  } else if (acao === "apagar_calculo") {
    const id = texto(e.calculoId, 40);
    if (!UUID_PEDIDO.test(id)) return erro("CALCULO_OBRIGATORIO", "Diga o calculoId (vem em consultar_notas_fiscais).");
    const calculo = (await ctx.fonte.calculosXml()).find((c) => c.id === id && empresaLiberada(ctx.permissoes, c.empresa_id ?? null));
    if (!calculo) return erro("CALCULO_NAO_ENCONTRADO", "Não achamos esse cálculo de XML entre as empresas liberadas para assistentes.");
    nova = { acao, resumo: resumoApagar(calculo.titulo, calculo.criado_em), empresa_id: calculo.empresa_id ?? null, dados: { calculoId: calculo.id, titulo: calculo.titulo } };
  } else return erro("ACAO_INVALIDA", 'Ação desconhecida. Use acao: "guardar_importacao" (com arquivos e empresa) ou "apagar_calculo" (com calculoId).');

  let criado: { id: string; vence_em: string };
  try {
    criado = await ctx.fonte.pedirAprovacao(nova);
  } catch (falha) {
    const motivo = falha instanceof Error && falha.message.startsWith("Limite") ? falha.message : "Não deu para criar o pedido agora. Tente de novo em instantes.";
    return erro("PEDIDO_FALHOU", motivo);
  }
  return {
    ok: true as const,
    pedido: { id: criado.id, acao: nova.acao, titulo: TITULO_ACAO[nova.acao], resumo: nova.resumo, situacao: "pendente" as const, venceEm: criado.vence_em },
    proximoPasso: `Nada foi feito ainda. Peça para a pessoa abrir ${URL_PUBLICA}/conta/pendencias e aprovar ou recusar. Depois use ver_aprovacoes para conferir.`,
    observacao: `O pedido vence em ${DIAS_PARA_VENCER} dias se ninguém decidir.`,
  };
}

export async function verAprovacoes(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "ver_aprovacoes")) return semPermissao("ver_aprovacoes");
  const e = ehObjeto(entrada) ? entrada : {};
  const id = texto(e.id, 40);
  const lista = (await ctx.fonte.aprovacoes()).filter((a) => empresaLiberada(ctx.permissoes, a.empresa_id) && (!id || a.id === id)).slice(0, 20);
  if (id && lista.length === 0) return erro("PEDIDO_NAO_ENCONTRADO", "Não achamos esse pedido de aprovação.");
  return {
    ok: true as const,
    pedidos: lista.map((a) => {
      const situacao = situacaoAgora(a, ctx.agora);
      return {
        id: a.id,
        acao: a.acao,
        titulo: TITULO_ACAO[a.acao],
        resumo: a.resumo,
        situacao,
        explicacao: EXPLICACAO_SITUACAO_APROVACAO[situacao],
        ...(a.motivo ? { motivo: a.motivo } : {}),
        criadoEm: a.criada_em,
        venceEm: a.vence_em,
        decididoEm: a.decidida_em,
      };
    }),
    verNoSite: `${URL_PUBLICA}/conta/pendencias`,
  };
}

export const EXECUTORES: Record<NomePrivada, (entrada: unknown, ctx: ContextoConta) => Promise<unknown>> = {
  listar_empresas: listarEmpresas,
  consultar_notas_fiscais: consultarNotasFiscais,
  apurar_periodo: apurarPeriodo,
  identificar_divergencias: identificarDivergencias,
  gerar_relatorio: gerarRelatorio,
  importar_xml: importarXml,
  conciliar_notas: conciliarNotas,
  acompanhar_pendencias: acompanharPendencias,
  pedir_aprovacao: pedirAprovacao,
  ver_aprovacoes: verAprovacoes,
};
