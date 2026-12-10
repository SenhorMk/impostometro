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
import { coberturaDoMes, notasDoPainel, planilhaDoMes, produtosDoMes, resumoPorMes, type CalculoComDetalhe, type NotaDoPainel } from "./painel.ts";
import { aplicarClassificacoes, resumirPremissas, SUGESTAO_PADRAO } from "./premissas.ts";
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

export async function identificarDivergencias(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "identificar_divergencias")) return semPermissao("identificar_divergencias");
  const e = ehObjeto(entrada) ? entrada : {};
  const carga = await carregar(ctx, e);
  if ("ok" in carga) return carga;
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

export async function importarXml(entrada: unknown, ctx: ContextoConta) {
  if (!podeUsar(ctx.permissoes, "importar_xml")) return semPermissao("importar_xml");
  const e = ehObjeto(entrada) ? entrada : {};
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
  const querGuardar = e.guardar === true;
  if (querGuardar && !ctx.permissoes.guardar)
    return erro(
      "GUARDAR_DESLIGADO",
      "A pessoa não liberou assistentes para guardar no histórico.",
      `Chame de novo com guardar: false para só calcular, ou peça para ela ligar "pode guardar no histórico" em ${ONDE_MUDAR}.`,
    );
  if (querGuardar && !empresaLiberada(ctx.permissoes, empresa?.id ?? null))
    return erro("EMPRESA_OBRIGATORIA", "Para guardar, diga em qual empresa liberada (campo empresa).");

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
  const totais = calculadas.reduce(
    (s, n) => ({ base: s.base + n.totais.baseCentavos, cbs: s.cbs + n.totais.cbsCentavos, ibs: s.ibs + n.totais.ibsCentavos, ok: s.ok + n.totais.itensCalculados, nao: s.nao + n.totais.itensComErro }),
    { base: 0, cbs: 0, ibs: 0, ok: 0, nao: 0 },
  );

  // 3. Guardar (só com permissão + pedido explícito).
  let guardado: { calculoId: string; verNoSite: string } | null = null;
  if (querGuardar && calculadas.length > 0) {
    const novo = calculoLote({ notas: calculadas, lidas: comClassificacao, ...versao, premissas, cobertura: { ...cobertura, ...(empresa ? { empresa: empresa.apelido } : {}) } });
    if (novo) {
      novo.titulo = `Assistente de IA · ${novo.titulo}`.slice(0, 200);
      novo.empresa_id = empresa?.id ?? null;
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

export const EXECUTORES: Record<NomePrivada, (entrada: unknown, ctx: ContextoConta) => Promise<unknown>> = {
  listar_empresas: listarEmpresas,
  consultar_notas_fiscais: consultarNotasFiscais,
  apurar_periodo: apurarPeriodo,
  identificar_divergencias: identificarDivergencias,
  gerar_relatorio: gerarRelatorio,
  importar_xml: importarXml,
};
