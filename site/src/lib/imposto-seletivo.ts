/**
 * Imposto Seletivo (IS) no site: quais produtos têm IS e o que fazer com eles.
 * Leitura fora do porte; não altera suas tabelas nem regras.
 *
 * O problema que isto resolve: para um NCM que tem IS (cerveja, refrigerante,
 * cigarro, carro...), a calculadora oficial EXIGE o grupo `impostoSeletivo` no
 * pedido. Sem ele, responde REG-013 e não calcula nem a CBS nem o IBS.
 *
 * As consultas abaixo são as MESMAS que o porte usa para achar a alíquota do IS
 * (prefixo do NCM, vigência e exceções): `buscarAliquotaAdValoremProduto` e
 * `buscarAliquotaAdRem`, de src/motor/tabelas.ts.
 *
 * Na versão 1.7.3 (tabelas V0074) as linhas de IS existem, mas TODOS os valores
 * de alíquota estão vazios: a Receita ainda não carregou as alíquotas da
 * MP 1.399/2026, e a calculadora pede que o chamador informe a alíquota
 * (REG-035, "ainda não foi definida em lei"). O site nunca inventa essa alíquota.
 *
 * O que dá para fazer sem inventar número:
 *  - REVENDA (comprou pronto e vende): a classificação oficial do IS é 200007,
 *    "Venda de bem ou serviço tributado pelo IS em operação anterior" (CST 200,
 *    não ocorrência). A calculadora devolve IS = 0 ("Sem Cálculo") e a CBS e o IBS
 *    normais. Ela ainda exige o campo da alíquota do IS, mas o valor não entra na
 *    conta: o teste imposto-seletivo.test.ts prova que 0% e 50% dão o mesmo
 *    resultado. Mandamos 0 só para preencher o campo, e não mostramos esse número.
 *  - FABRICAÇÃO ou IMPORTAÇÃO: o IS entra na base da CBS e do IBS, então sem a
 *    alíquota do IS nenhum dos três sai certo. Mostramos "não calculado" e o motivo.
 *
 * Quando a Receita publicar as alíquotas, `aliquotaPublicada` vira true sozinha;
 * aí é hora de ligar o cálculo para quem fabrica (docs/manutencao.md).
 */
import { buscarAliquotaAdRem, buscarAliquotaAdValoremProduto } from "../motor/tabelas.ts";
import { INICIO_COBRANCA } from "./calendario.ts";

/** Id do Imposto Seletivo na tabela TRIBUTO da calculadora oficial. */
const ID_TRIBUTO_IS = 1;

/** cClassTrib oficial do IS para revenda (CST 200, não ocorrência do fato gerador). */
export const CLASSIFICACAO_IS_REVENDA = "200007";

export type SituacaoSeletivo = "revenda" | "fabricacao";

/** Grupos de produtos do IS, pelas posições da NCM que aparecem na tabela oficial. */
export const GRUPOS_SELETIVO: { id: string; nome: string; prefixos: string[] }[] = [
  { id: "bebidas-acucaradas", nome: "Bebidas açucaradas", prefixos: ["2202"] },
  { id: "bebidas-alcoolicas", nome: "Bebidas alcoólicas", prefixos: ["2203", "2204", "2205", "2206", "2208"] },
  { id: "fumo", nome: "Cigarros e outros produtos do fumo", prefixos: ["2401", "2402", "2403", "2404"] },
  { id: "minerais", nome: "Bens minerais", prefixos: ["2601", "2709", "2711"] },
  { id: "veiculos", nome: "Automóveis", prefixos: ["8703"] },
  { id: "aeronaves", nome: "Aeronaves", prefixos: ["8802"] },
  { id: "embarcacoes", nome: "Embarcações", prefixos: ["8903"] },
];

export function grupoDoNcm(ncm: string): (typeof GRUPOS_SELETIVO)[number] | null {
  return GRUPOS_SELETIVO.find((g) => g.prefixos.some((p) => ncm.startsWith(p))) ?? null;
}

export type AvisoSeletivo = {
  ncm: string;
  grupo: string;
  /** "ad valorem" = % sobre o preço; "ad rem" = valor fixo por unidade (ex.: maço) */
  tipos: ("ad valorem" | "ad rem")[];
  /** true quando a calculadora oficial já tem o valor da alíquota para a data */
  aliquotaPublicada: boolean;
};

/** Se o NCM (8 dígitos) tem Imposto Seletivo na tabela oficial, devolve o aviso; senão, null. */
export function avisoSeletivo(ncm: string, data: string): AvisoSeletivo | null {
  const codigo = ncm.replace(/\D/g, "");
  if (codigo.length !== 8) return null;
  const dia = data < INICIO_COBRANCA ? INICIO_COBRANCA : data; // o IS só é cobrado a partir de 1º/3/2027 (lib/calendario.ts)
  const tipos: AvisoSeletivo["tipos"] = [];
  let publicada = false;
  const adValorem = buscarAliquotaAdValoremProduto(codigo, ID_TRIBUTO_IS, dia);
  if (adValorem) {
    tipos.push("ad valorem");
    publicada ||= adValorem.valor !== null;
  }
  const adRem = buscarAliquotaAdRem(codigo, ID_TRIBUTO_IS, dia);
  if (adRem) {
    tipos.push("ad rem");
    publicada ||= adRem.valor !== null;
  }
  if (tipos.length === 0) return null;
  return { ncm: codigo, grupo: grupoDoNcm(codigo)?.nome ?? "Produto com Imposto Seletivo", tipos, aliquotaPublicada: publicada };
}

/**
 * Campos que um item de REVENDA precisa levar para a calculadora oficial calcular a
 * CBS e o IBS. O 0 da alíquota só preenche o campo obrigatório (ver o topo do arquivo).
 */
export function grupoRevenda(base: number, quantidade: number, unidade: string) {
  return { cst: CLASSIFICACAO_IS_REVENDA.slice(0, 3), cClassTrib: CLASSIFICACAO_IS_REVENDA, baseCalculo: base, quantidade, unidade };
}

/** Vai em aliquotasNominais.impostoSeletivo na revenda: só preenche o campo obrigatório, não entra na conta. */
export const ALIQUOTA_PREENCHIMENTO_REVENDA = { adValorem: 0 } as const;

/**
 * CFOP de venda de mercadoria comprada de terceiros (revenda), em operação no Brasil.
 * x102 venda de mercadoria adquirida de terceiros; x104 idem, fora do estabelecimento;
 * x106 idem, sem transitar pelo estabelecimento; x403 e x405 idem, com substituição tributária.
 * Começa com 5 (mesmo estado) ou 6 (outro estado). Exportação (7xxx) não entra: é outra classificação.
 */
export function cfopDeRevenda(cfop: string | undefined): boolean {
  return !!cfop && /^[56](102|104|106|403|405)$/.test(cfop.replace(/\D/g, ""));
}

/** Texto do erro quando o produto tem IS e não é revenda. */
export function mensagemSemAliquota(aviso: AvisoSeletivo): string {
  return (
    `${aviso.grupo} pagam Imposto Seletivo uma vez só, no começo da cadeia (fabricação, extração ou importação). Nessa venda o Imposto Seletivo entra na base da CBS e do IBS, ` +
    "e a Receita ainda não colocou as alíquotas dele na calculadora oficial. Por isso não calculamos: preferimos não mostrar um número inventado."
  );
}

/** "...com enquadramento legal em Art. 410, ..." → "Art. 410" (memória oficial do IS) */
export function fundamentacaoDaMemoria(memoria: string | undefined): string | undefined {
  return memoria?.match(/enquadramento legal em ([^,]+)/)?.[1];
}
