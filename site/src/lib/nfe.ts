/**
 * Leitura de XML de NF-e (modelo 55) e NFC-e (modelo 65) — T16 — e de NFS-e no padrão
 * nacional (Emissor Nacional / Sefin Nacional, leiaute v1.01) — T25.
 *
 * Roda no NAVEGADOR: o arquivo da nota não sai do computador da pessoa. Só os
 * dados fiscais de cada item (NCM, valor, município, classificação) vão para o
 * cálculo. Nome, CPF/CNPJ e endereço do cliente final são ignorados (LGPD).
 *
 * Também roda no Node (testes em nfe.test.ts), por isso não usa DOMParser.
 */
import { XMLParser } from "fast-xml-parser";
import { UF_POR_CODIGO } from "./ufs.ts";

export { UF_POR_CODIGO };

export type ItemNota = {
  numero: number; // nItem (na NFS-e, sempre 1: a nota tem um serviço só)
  descricao: string; // xProd (na NFS-e, xDescServ)
  /** produto: NCM de 8 dígitos. Serviço (NFS-e): fica "" e o código vai em `nbs`. */
  ncm: string;
  /** T25: serviço da NFS-e, código NBS de 9 dígitos (serv/cServ/cNBS). Nunca junto com NCM. */
  nbs?: string;
  cfop: string;
  quantidade: string; // qCom, como veio
  unidade: string; // uCom
  /** valor em centavos que entra na base: vProd − vDesc + vFrete + vSeg + vOutro */
  baseCentavos: number;
  /** de onde veio a base: "nota" (vBC do grupo IBSCBS) ou "estimada" (soma acima) */
  origemBase: "nota" | "estimada";
  cst: string | null; // do grupo IBSCBS, se a nota já tiver
  cClassTrib: string | null;
  /** T35: preenchidos na hora de calcular (src/lib/premissas.ts), não pelo leitor. */
  classificacaoUsada?: string;
  origemClassificacao?: "nota" | "confirmada" | "sugerida";
  /**
   * T69 (conciliação): CBS e IBS que a PRÓPRIA NOTA destacou, em centavos, como vieram no XML.
   * NF-e/NFC-e: det/imposto/IBSCBS/gIBSCBS/gCBS/vCBS e .../gIBSCBS/vIBS. NFS-e nacional:
   * infNFSe/IBSCBS/totCIBS/gCBS/vCBS e .../totCIBS/gIBS/vIBSTot. Ausente = a nota não trouxe.
   */
  destacado?: Destacado;
};

export type Destacado = { cbsCentavos: number; ibsCentavos: number };

/** Lê os dois valores destacados; só devolve quando os dois vieram e são válidos (nunca inventa zero). */
export function lerDestacado(cbs: string, ibs: string): Destacado | undefined {
  if (!cbs || !ibs) return undefined;
  try {
    return { cbsCentavos: centavos(cbs), ibsCentavos: centavos(ibs) };
  } catch {
    return undefined;
  }
}

export type NotaLida = {
  arquivo: string;
  chave: string; // 44 dígitos (NF-e/NFC-e) ou 50 caracteres (NFS-e)
  modelo: "NF-e" | "NFC-e" | "NFS-e";
  numero: string;
  serie: string;
  data: string; // AAAA-MM-DD da emissão (na NFS-e, a data de competência)
  municipio: number; // código IBGE do local do fato gerador
  uf: string;
  itens: ItemNota[];
  avisos: string[];
  /** CNPJ (ou CPF) de quem EMITIU a nota: a sua empresa. Do cliente final nada é guardado. (T34) */
  emitente: string;
  /** O que o protocolo da SEFAZ diz (na NFS-e: o cStat da própria nota) da nota (T34). Sem protocolo = não sabemos se foi autorizada. */
  autorizacao: Autorizacao;
};

export type Autorizacao =
  | { situacao: "autorizada"; codigo: string }
  | { situacao: "sem_protocolo" }
  | { situacao: "cancelada" | "denegada" | "outra"; codigo: string; descricao: string };

/** Evento da NF-e enviado como arquivo separado (por exemplo, o cancelamento). (T34) */
export type EventoNota = { arquivo: string; chave: string; tipo: string; descricao: string; cancelamento: boolean };

/** Um XML de evento (cancelamento etc.) não é nota: volta ok=false com o evento lido em `evento`. */
export type ResultadoLeitura = { ok: true; nota: NotaLida } | { ok: false; arquivo: string; motivo: string; evento?: EventoNota };


const leitor = new XMLParser({
  ignoreAttributes: false,
  removeNSPrefix: true,
  parseTagValue: false, // números ficam como texto: nada de arredondar pelo caminho
  trimValues: true,
  isArray: (nome) => nome === "det",
  processEntities: true,
});

type No = Record<string, unknown>;
const no = (x: unknown): No => (x && typeof x === "object" ? (x as No) : {});
const texto = (x: unknown): string => (typeof x === "string" ? x : typeof x === "number" ? String(x) : "");
/** Só põe o campo no item quando a nota trouxe os valores (itens antigos continuam iguais). */
const comDestacado = (d: Destacado | undefined) => (d ? { destacado: d } : {});

/** "123.45" → 12345. Aceita até 2 casas (o padrão da NF-e para valores). */
export function centavos(valor: string): number {
  if (!valor) return 0;
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(valor.trim());
  if (!m) throw new Error(`valor inválido: "${valor}"`);
  const n = Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0"));
  return m[1] ? -n : n;
}

/** Procura o grupo IBSCBS do item (layout da reforma, NT 2025.002). */
function grupoIbsCbs(imposto: No): No | null {
  const g = imposto.IBSCBS;
  return g && typeof g === "object" ? (g as No) : null;
}

/** Maior XML de nota aceito. Uma NF-e com 990 itens tem uns 2 MB; 10 MB dá folga. */
export const LIMITE_BYTES_XML = 10 * 1024 * 1024;

/**
 * Segurança: nota fiscal de verdade nunca tem DOCTYPE nem ENTITY. Recusamos antes de ler,
 * para fechar a porta a "XML bomba" (entidades que se multiplicam até travar o navegador)
 * e a qualquer truque de entidade externa (XXE).
 */
export function xmlSuspeito(xml: string): boolean {
  return /<!DOCTYPE|<!ENTITY/i.test(xml);
}

export class ErroZip extends Error {}

/**
 * Filtro para o unzipSync do fflate (segurança contra "zip bomba"): só abre .xml, recusa
 * arquivo que descompactado passe de LIMITE_BYTES_XML, mais de `maxArquivos` XMLs ou mais
 * de `maxTotal` bytes somando tudo. O tamanho vem do índice do .zip, antes de descompactar.
 */
export function filtroXmlDoZip(maxArquivos = 2000, maxTotal = 300 * 1024 * 1024) {
  let arquivos = 0;
  let total = 0;
  return (a: { name: string; originalSize: number }): boolean => {
    if (!a.name.toLowerCase().endsWith(".xml")) return false;
    if (a.originalSize > LIMITE_BYTES_XML) throw new ErroZip(`O arquivo ${a.name.split("/").pop()} dentro do .zip é grande demais para uma nota.`);
    arquivos++;
    total += a.originalSize;
    if (arquivos > maxArquivos) throw new ErroZip(`O .zip tem mais de ${maxArquivos} XMLs. Divida em partes menores.`);
    if (total > maxTotal) throw new ErroZip("O .zip descompactado ficou grande demais. Divida em partes menores.");
    return true;
  };
}

export function lerNota(arquivo: string, xml: string): ResultadoLeitura {
  if (xml.length > LIMITE_BYTES_XML) return { ok: false, arquivo, motivo: "O arquivo é grande demais para uma nota fiscal." };
  if (xmlSuspeito(xml)) return { ok: false, arquivo, motivo: "O arquivo tem uma declaração DOCTYPE/ENTITY, que nota fiscal não tem. Por segurança, não lemos." };
  let raiz: No;
  try {
    raiz = no(leitor.parse(xml));
  } catch {
    return { ok: false, arquivo, motivo: "O arquivo não é um XML válido." };
  }

  // Aceita a nota "pura" (<NFe>) ou com o protocolo de autorização (<nfeProc>).
  const nfe = no(no(raiz.nfeProc).NFe ?? raiz.NFe);
  const inf = no(nfe.infNFe);
  if (!inf.ide) {
    const evento = lerEvento(arquivo, raiz);
    if (evento) return { ok: false, arquivo, motivo: `É um evento da nota (${evento.descricao}), não uma nota.`, evento };
    if (raiz.NFSe) return lerNfse(arquivo, raiz);
    if (raiz.CompNfse || raiz.ConsultarNfseResposta || raiz.nfse || raiz.Nfse)
      return {
        ok: false,
        arquivo,
        motivo:
          "É uma NFS-e no padrão próprio da prefeitura (ABRASF ou outro). Lemos a NFS-e do padrão nacional (Emissor Nacional), que é o XML baixado em nfse.gov.br.",
      };
    if (raiz.cteProc || raiz.CTe) return { ok: false, arquivo, motivo: "É um CT-e (conhecimento de transporte), não uma nota de venda." };
    return { ok: false, arquivo, motivo: "Não encontramos uma NF-e, NFC-e ou NFS-e neste arquivo." };
  }

  const ide = no(inf.ide);
  const mod = texto(ide.mod);
  if (mod !== "55" && mod !== "65") return { ok: false, arquivo, motivo: `Modelo de documento ${mod || "desconhecido"} não é NF-e (55) nem NFC-e (65).` };
  if (texto(ide.tpNF) === "0") return { ok: false, arquivo, motivo: "É uma nota de entrada (compra). Aqui calculamos as suas vendas." };

  const avisos: string[] = [];
  const fin = texto(ide.finNFe);
  if (fin === "4") return { ok: false, arquivo, motivo: "É uma nota de devolução. Ela não entra no imposto das vendas." };
  if (fin === "2" || fin === "3") avisos.push("Nota complementar ou de ajuste: confira se o valor deve mesmo entrar na soma.");

  // Local do fato gerador: o campo novo da reforma (cMunFGIBS), se existir; senão o cMunFG.
  // Suposição: em venda presencial (NFC-e) é o município da loja.
  const cMun = texto(ide.cMunFGIBS) || texto(ide.cMunFG);
  if (!/^\d{7}$/.test(cMun)) return { ok: false, arquivo, motivo: "A nota não informa o município do fato gerador." };
  const uf = UF_POR_CODIGO[cMun.slice(0, 2)];
  if (!uf) return { ok: false, arquivo, motivo: `Município ${cMun} com código de estado desconhecido.` };

  const dh = texto(ide.dhEmi) || texto(ide.dEmi);
  const data = dh.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { ok: false, arquivo, motivo: "A nota não informa a data de emissão." };

  const chave = texto(inf["@_Id"]).replace(/^NFe/, "");
  const itens: ItemNota[] = [];
  const dets = Array.isArray(inf.det) ? (inf.det as unknown[]) : [];
  if (dets.length === 0) return { ok: false, arquivo, motivo: "A nota não tem itens." };

  for (const d of dets) {
    const det = no(d);
    const prod = no(det.prod);
    const numero = Number(texto(det["@_nItem"])) || itens.length + 1;
    const ncm = texto(prod.NCM);
    const g = grupoIbsCbs(no(det.imposto));
    let baseCentavos: number;
    let origemBase: ItemNota["origemBase"] = "estimada";
    try {
      const vBC = texto(no(g?.gIBSCBS).vBC);
      if (vBC) {
        baseCentavos = centavos(vBC);
        origemBase = "nota";
      } else {
        baseCentavos =
          centavos(texto(prod.vProd)) - centavos(texto(prod.vDesc)) + centavos(texto(prod.vFrete)) + centavos(texto(prod.vSeg)) + centavos(texto(prod.vOutro));
      }
    } catch (e) {
      avisos.push(`Item ${numero}: ${(e as Error).message}. Item ignorado.`);
      continue;
    }
    itens.push({
      numero,
      descricao: texto(prod.xProd).slice(0, 120),
      ncm,
      cfop: texto(prod.CFOP),
      quantidade: texto(prod.qCom) || "1",
      unidade: texto(prod.uCom).slice(0, 6) || "UN",
      baseCentavos,
      origemBase,
      cst: g ? texto(g.CST) || null : null,
      cClassTrib: g ? texto(g.cClassTrib) || null : null,
      ...comDestacado(lerDestacado(texto(no(no(g?.gIBSCBS).gCBS).vCBS), texto(no(g?.gIBSCBS).vIBS))),
    });
  }

  const emit = no(inf.emit);
  const emitente = (texto(emit.CNPJ) || texto(emit.CPF)).replace(/\D/g, "");

  return {
    ok: true,
    nota: {
      emitente,
      autorizacao: autorizacaoDe(no(no(raiz.nfeProc).protNFe)),
      arquivo,
      chave,
      modelo: mod === "55" ? "NF-e" : "NFC-e",
      numero: texto(ide.nNF),
      serie: texto(ide.serie),
      data,
      municipio: Number(cMun),
      uf,
      itens,
      avisos,
    },
  };
}

/**
 * Situação da nota pelo protocolo da SEFAZ (protNFe/infProt/cStat), quando o XML traz o protocolo.
 * 100 e 150 = autorizada; 101, 151 e 155 = cancelada; 110, 301, 302 e 303 = denegada.
 * Fonte: Manual de Orientação do Contribuinte da NF-e, tabela de códigos de status.
 */
export function autorizacaoDe(prot: No): Autorizacao {
  const info = no(prot.infProt);
  const codigo = texto(info.cStat);
  if (!codigo) return { situacao: "sem_protocolo" };
  const descricao = texto(info.xMotivo).slice(0, 120);
  if (codigo === "100" || codigo === "150") return { situacao: "autorizada", codigo };
  if (["101", "151", "155"].includes(codigo)) return { situacao: "cancelada", codigo, descricao: descricao || "Cancelamento homologado" };
  if (["110", "301", "302", "303"].includes(codigo)) return { situacao: "denegada", codigo, descricao: descricao || "Uso denegado" };
  return { situacao: "outra", codigo, descricao: descricao || "Situação não reconhecida" };
}

/** Códigos de evento de cancelamento da NF-e (110111 cancelamento, 110112 cancelamento por substituição). */
const EVENTOS_CANCELAMENTO = new Set(["110111", "110112"]);

/** Lê um XML de evento (procEventoNFe ou evento solto). null se não for evento de NF-e nem de NFS-e. */
function lerEvento(arquivo: string, raiz: No): EventoNota | null {
  const nfse = lerEventoNfse(arquivo, raiz);
  if (nfse) return nfse;
  const proc = no(raiz.procEventoNFe);
  const evento = no(proc.evento ?? raiz.evento);
  const inf = no(evento.infEvento);
  const chave = texto(inf.chNFe);
  const tipo = texto(inf.tpEvento);
  if (!/^\d{44}$/.test(chave) || !tipo) return null;
  const descricao = (texto(no(inf.detEvento).descEvento) || `Evento ${tipo}`).slice(0, 80);
  return { arquivo, chave, tipo, descricao, cancelamento: EVENTOS_CANCELAMENTO.has(tipo) };
}

// ---------------------------------------------------------------------------------------------
// T25: NFS-e do padrão nacional (Emissor Nacional / Sefin Nacional, leiaute v1.01)
//
// Estrutura usada (esquemas oficiais NFSe_v1.01.xsd e tiposComplexos_v1.01.xsd, pacote de 24/11/2026):
//   NFSe/infNFSe@Id ............................ "NFS" + chave de 50 caracteres
//   NFSe/infNFSe/nNFSe ......................... número da nota
//   NFSe/infNFSe/xNBS, xTribNac ................ descrição oficial do serviço (usada no lugar do texto livre)
//   NFSe/infNFSe/cStat ......................... 100 gerada, 102 decisão judicial, 103 avulsa, 107 MEI
//   NFSe/infNFSe/cLocIncid ..................... município de incidência do ISS
//   NFSe/infNFSe/valores/vISSQN ................ ISS da nota (sai da base do IBS/CBS)
//   NFSe/infNFSe/IBSCBS/cLocalidadeIncid ....... município de incidência do IBS/CBS (quando a nota já traz)
//   NFSe/infNFSe/IBSCBS/valores/vBC ............ base do IBS/CBS calculada pela Sefin Nacional
//   .../DPS/infDPS/dCompet, dhEmi, tpAmb, tpEmit, serie, nDPS
//   .../DPS/infDPS/prest/CNPJ|CPF e prest/regTrib/opSimpNac
//   .../DPS/infDPS/serv/locPrest/cLocPrestacao | cPaisPrestacao
//   .../DPS/infDPS/serv/cServ/cNBS .............. código NBS do serviço (xDescServ, texto livre, é ignorado)
//   .../DPS/infDPS/valores/vServPrest/vServ, vDescCondIncond/vDescIncond, vAjusteBC
//   .../DPS/infDPS/IBSCBS/valores/trib/CST e cClassTrib (layout da reforma, NT 004/009 SE/CGNFS-e)
//
// Do tomador (cliente) nada é lido nem guardado (LGPD), como na NF-e.
// ---------------------------------------------------------------------------------------------

/** cStat da NFS-e nacional: todos são notas geradas e válidas (o cancelamento vem por evento). */
const CSTAT_NFSE: Record<string, string> = { "100": "NFS-e gerada", "102": "NFS-e de decisão judicial", "103": "NFS-e avulsa", "107": "NFS-e de MEI" };

/** Eventos de cancelamento da NFS-e nacional: e101101 cancelamento, e105102 cancelamento por substituição. */
const EVENTOS_CANCELAMENTO_NFSE = new Set(["101101", "105102"]);

function lerNfse(arquivo: string, raiz: No): ResultadoLeitura {
  const inf = no(no(raiz.NFSe).infNFSe);
  const dps = no(no(inf.DPS).infDPS);
  if (!dps.prest) return { ok: false, arquivo, motivo: "A NFS-e não traz a declaração do serviço (DPS). Baixe o XML completo da nota no Emissor Nacional." };

  const avisos: string[] = [];
  if (texto(dps.tpAmb) === "2") avisos.push("Nota emitida no ambiente de testes (produção restrita): ela não tem valor fiscal.");
  const tpEmit = texto(dps.tpEmit);
  if (tpEmit === "2" || tpEmit === "3")
    avisos.push(`Nota emitida pelo ${tpEmit === "2" ? "tomador (cliente)" : "intermediário"}, não pelo prestador. Contamos como venda do prestador.`);
  if (dps.subst) avisos.push(`Esta nota substitui a NFS-e ${texto(no(dps.subst).chSubstda) || "anterior"}. Se a antiga também foi enviada, ela só sai da soma com o evento de cancelamento.`);

  const ibscbsNota = no(inf.IBSCBS);
  const serv = no(dps.serv);
  const locPrest = no(serv.locPrest);
  // Município da operação: o do IBS/CBS (campo da reforma), se a nota já trouxer; senão o de incidência do ISS;
  // senão o local da prestação. Suposição: até a Sefin Nacional preencher cLocalidadeIncid, o local do ISS vale para o IBS/CBS.
  const cMun = texto(ibscbsNota.cLocalidadeIncid) || texto(inf.cLocIncid) || texto(locPrest.cLocPrestacao);
  if (!/^\d{7}$/.test(cMun)) {
    if (texto(locPrest.cPaisPrestacao))
      return { ok: false, arquivo, motivo: "Serviço prestado no exterior: a nota não tem município brasileiro de incidência. Confira com o seu contador." };
    return { ok: false, arquivo, motivo: "A nota não informa o município de incidência do imposto." };
  }
  const uf = UF_POR_CODIGO[cMun.slice(0, 2)];
  if (!uf) return { ok: false, arquivo, motivo: `Município ${cMun} com código de estado desconhecido.` };

  // Serviço: o mês que vale é o da competência (quando o serviço foi prestado), não o dia em que a nota saiu.
  const data = (texto(dps.dCompet) || texto(dps.dhEmi)).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { ok: false, arquivo, motivo: "A nota não informa a data de competência." };

  const valores = no(dps.valores);
  const cServ = no(serv.cServ);
  const trib = no(no(no(dps.IBSCBS).valores).trib);
  let baseCentavos: number;
  let origemBase: ItemNota["origemBase"] = "estimada";
  try {
    const vBC = texto(no(ibscbsNota.valores).vBC);
    if (vBC) {
      baseCentavos = centavos(vBC);
      origemBase = "nota";
    } else {
      // Mesma regra da Sefin Nacional para 2027–2032 (NT 009 SE/CGNFS-e, v1.02, item 2.13):
      // vBC = vServ − desconto incondicionado − ajustes de base − ISSQN (+ ajuste de comércio exterior).
      // Ajustes de base não são somados aqui: quando a nota tem, avisamos.
      baseCentavos =
        centavos(texto(no(valores.vServPrest).vServ)) - centavos(texto(no(valores.vDescCondIncond).vDescIncond)) - centavos(texto(no(inf.valores).vISSQN));
      if (valores.vAjusteBC) avisos.push("A nota tem ajuste da base de cálculo (vAjusteBC) que não descontamos: a base é estimada e pode estar maior.");
    }
  } catch (e) {
    return { ok: false, arquivo, motivo: `A nota tem um ${(e as Error).message}.` };
  }

  const opSimpNac = texto(no(no(dps.prest).regTrib).opSimpNac);
  if (opSimpNac === "2" || opSimpNac === "3")
    avisos.push(
      `Prestador ${opSimpNac === "2" ? "MEI" : "do Simples Nacional"}: em 2027 a CBS e o IBS de quem é do Simples são pagos dentro da guia do Simples (DAS). O valor aqui é o da regra geral, para comparação.`,
    );

  const prest = no(dps.prest);
  const emitente = (texto(prest.CNPJ) || texto(prest.CPF)).replace(/\D/g, "");
  const cStat = texto(inf.cStat);
  const autorizacao: Autorizacao = !cStat
    ? { situacao: "sem_protocolo" }
    : CSTAT_NFSE[cStat]
      ? { situacao: "autorizada", codigo: cStat }
      : { situacao: "outra", codigo: cStat, descricao: "Situação da NFS-e não reconhecida" };

  return {
    ok: true,
    nota: {
      emitente,
      autorizacao,
      arquivo,
      chave: texto(inf["@_Id"]).replace(/^NFS/, ""),
      modelo: "NFS-e",
      numero: texto(inf.nNFSe),
      serie: "",
      data,
      municipio: Number(cMun),
      uf,
      itens: [
        {
          numero: 1,
          // LGPD: a descrição livre do serviço (xDescServ) costuma ter nome do cliente, contrato, processo...
          // Usamos a descrição OFICIAL do código (tabela NBS ou lista nacional de serviços), que a própria nota traz.
          descricao: (texto(inf.xNBS) || texto(inf.xTribNac) || "Serviço").slice(0, 120),
          ncm: "",
          nbs: texto(cServ.cNBS),
          cfop: "",
          quantidade: "1",
          unidade: "UN",
          baseCentavos,
          origemBase,
          cst: texto(trib.CST) || null,
          cClassTrib: texto(trib.cClassTrib) || null,
          ...comDestacado(lerDestacado(texto(no(no(ibscbsNota.totCIBS).gCBS).vCBS), texto(no(no(ibscbsNota.totCIBS).gIBS).vIBSTot))),
        },
      ],
      avisos,
    },
  };
}

/**
 * Evento da NFS-e nacional (evento/infEvento/pedRegEvento/infPedReg ou o pedido solto).
 * O cancelamento (e101101) e o cancelamento por substituição (e105102) tiram a nota da soma.
 */
function lerEventoNfse(arquivo: string, raiz: No): EventoNota | null {
  const ped = no(no(no(no(raiz.evento).infEvento).pedRegEvento).infPedReg ?? no(raiz.pedRegEvento).infPedReg);
  const chave = texto(ped.chNFSe);
  if (!/^\d{6}[0-9A-Z]{14}\d{30}$/.test(chave)) return null;
  const nome = Object.keys(ped).find((k) => /^e\d{6}$/.test(k));
  if (!nome) return null;
  const tipo = nome.slice(1);
  const descricao = (texto(no(ped[nome]).xDesc) || `Evento ${tipo} da NFS-e`).slice(0, 80);
  return { arquivo, chave, tipo, descricao, cancelamento: EVENTOS_CANCELAMENTO_NFSE.has(tipo) };
}

/** O código fiscal do item, com o nome certo para mostrar: NCM (produto) ou NBS (serviço). */
export function codigoDoItem(i: Pick<ItemNota, "ncm" | "nbs">): { tipo: "NCM" | "NBS"; codigo: string } {
  return i.nbs !== undefined ? { tipo: "NBS", codigo: i.nbs } : { tipo: "NCM", codigo: i.ncm };
}
