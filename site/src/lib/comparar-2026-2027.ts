/**
 * Comparação "2026 x 2027": PIS e Cofins de hoje contra CBS (e o IBS de teste) de 2027.
 *
 * O lado de 2027 vem da calculadora da Receita (o porte, via /api/calcular): a tela pede a CBS e o
 * IBS da venda e da compra, e aqui só subtraímos os centavos. O lado de 2026 NÃO está na calculadora
 * da Receita (ela só faz CBS, IBS e IS). Por isso a conta do PIS/Cofins fica aqui, em src/lib, fora
 * do porte, com as alíquotas gerais da lei escritas ao lado (regra 2 do AGENTS.md):
 *
 *   lucro presumido (regime cumulativo): PIS 0,65% + Cofins 3% = 3,65% da receita, sem crédito
 *     (Lei 9.715/1998, art. 8º, I; Lei 9.718/1998, art. 8º)
 *   lucro real (regime não cumulativo): PIS 1,65% + Cofins 7,6% = 9,25% da receita, menos 9,25%
 *     das compras que a lei deixava creditar (Lei 10.637/2002 e Lei 10.833/2003, arts. 2º e 3º)
 *
 * O resultado é uma ESTIMATIVA e a tela diz isso: alíquotas especiais (monofásicos, alíquota zero,
 * substituição tributária), outras receitas e ajustes da apuração ficam fora.
 *
 * Funções puras, testadas em comparar-2026-2027.test.ts. Tudo em centavos.
 */

export type Regime = "presumido" | "real";

/** Alíquotas gerais do PIS e da Cofins, em centésimos de ponto percentual (0,65% = 65). */
export const PIS_COFINS = {
  presumido: { pis: 65, cofins: 300, nome: "Lucro presumido (PIS/Cofins cumulativo)" },
  real: { pis: 165, cofins: 760, nome: "Lucro real (PIS/Cofins não cumulativo)" },
} as const;

export const centavos = (reais: number) => Math.round(reais * 100);
const percentualDe = (valorCentavos: number, centesimosDePonto: number) => Math.round((valorCentavos * centesimosDePonto) / 10_000);

export type PisCofins2026 = { debitoCentavos: number; creditoCentavos: number; aPagarCentavos: number; percentual: number };

/**
 * PIS + Cofins de um mês em 2026.
 * comprasComCredito: no lucro real, só as compras que davam crédito de PIS/Cofins (insumos, mercadoria de revenda, energia...).
 * No presumido não há crédito, então esse valor é ignorado.
 * Se o crédito passa do débito, o "a pagar" é zero (o saldo fica para o mês seguinte).
 */
export function pisCofins2026(regime: Regime, vendas: number, comprasComCredito = 0): PisCofins2026 {
  const { pis, cofins } = PIS_COFINS[regime];
  const aliquota = pis + cofins;
  const debitoCentavos = percentualDe(centavos(vendas), aliquota);
  const creditoCentavos = regime === "real" ? percentualDe(centavos(comprasComCredito), aliquota) : 0;
  return { debitoCentavos, creditoCentavos, aPagarCentavos: Math.max(0, debitoCentavos - creditoCentavos), percentual: aliquota / 100 };
}

/** Valores de 2027 como a calculadora devolveu (em reais). Compra ausente = sem compras. */
export type Calculo2027 = { cbsVenda: number; ibsVenda: number; cbsCompra?: number; ibsCompra?: number };

export type Comparacao = {
  em2026: PisCofins2026;
  em2027: {
    cbsDebitoCentavos: number;
    cbsCreditoCentavos: number;
    cbsAPagarCentavos: number;
    ibsAPagarCentavos: number;
    totalCentavos: number;
  };
  /** total de 2027 menos o PIS/Cofins de 2026: positivo = paga mais em 2027 */
  diferencaCentavos: number;
};

export function comparar(regime: Regime, vendas: number, comprasComCredito2026: number, c: Calculo2027): Comparacao {
  const em2026 = pisCofins2026(regime, vendas, comprasComCredito2026);
  const cbsDebitoCentavos = centavos(c.cbsVenda);
  const cbsCreditoCentavos = centavos(c.cbsCompra ?? 0);
  const cbsAPagarCentavos = Math.max(0, cbsDebitoCentavos - cbsCreditoCentavos);
  // Crédito de CBS só abate CBS; crédito de IBS só abate IBS (LC 214, art. 47).
  const ibsAPagarCentavos = Math.max(0, centavos(c.ibsVenda) - centavos(c.ibsCompra ?? 0));
  const totalCentavos = cbsAPagarCentavos + ibsAPagarCentavos;
  return {
    em2026,
    em2027: { cbsDebitoCentavos, cbsCreditoCentavos, cbsAPagarCentavos, ibsAPagarCentavos, totalCentavos },
    diferencaCentavos: totalCentavos - em2026.aPagarCentavos,
  };
}
