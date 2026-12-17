/**
 * Crédito presumido de CBS sobre o estoque de 31/12/2026 (LC 214/2025, art. 381; Decreto 12.955/2026, arts. 605 a 613).
 *
 * Esta conta NÃO vem da calculadora da Receita (ela calcula a CBS de uma operação, não este crédito
 * de transição). Por isso fica aqui em src/lib, fora do porte, com a regra e o artigo escritos ao lado
 * (regra 2 do AGENTS.md). Só faz a conta da lei:
 *
 *   crédito = estoque elegível × 9,25%  (art. 381, § 3º, I: bens nacionais, pelo custo de aquisição)
 *   uso     = 12 parcelas mensais, só para pagar CBS (sem ressarcimento nem compensação com outro tributo)
 *
 * Quem decide o que é "estoque elegível" é a empresa com o contador: o site pede esse valor já sem os
 * itens que a lei exclui (ver EXCLUSOES). Importados não usam 9,25%: o crédito é o PIS/Cofins-Importação
 * efetivamente pago, sem o adicional (art. 381, § 3º, II), e por isso ficam fora desta conta.
 *
 * Funções puras, testadas em credito-estoque.test.ts. Tudo em centavos para não somar erro de arredondamento.
 */

/** Percentual do art. 381, § 3º, I (1,65% de PIS + 7,6% de Cofins do regime não cumulativo). */
export const PERCENTUAL_CREDITO_ESTOQUE = 9.25;
export const PARCELAS_CREDITO_ESTOQUE = 12;
/** Data do inventário (posição do estoque) e prazo para apropriar o crédito. */
export const DATA_DO_ESTOQUE = "2026-12-31";
export const PRAZO_APROPRIACAO = "2027-06-30";

export type RegimeEm2026 = "presumido" | "real" | "simples" | "mei";

/** O que não entra no valor do estoque (art. 381, § 1º, e Decreto 12.955/2026). */
export const EXCLUSOES = [
  "Bens de uso e consumo da empresa (material de escritório, limpeza)",
  "Ativo imobilizado (máquinas, móveis, veículos) e imóveis",
  "Bens comprados com alíquota zero, isenção, suspensão ou não incidência de PIS/Cofins",
  "Mercadorias de terceiros (em consignação, por exemplo)",
  "Bens importados: o crédito deles é o PIS/Cofins-Importação pago, não 9,25%",
] as const;

export type CreditoEstoque = {
  estoqueCentavos: number;
  creditoCentavos: number;
  /** 12 parcelas; a diferença de arredondamento (no máximo 11 centavos) fica na última. */
  parcelasCentavos: number[];
};

export function creditoDoEstoque(estoqueElegivel: number): CreditoEstoque {
  if (!Number.isFinite(estoqueElegivel) || estoqueElegivel < 0) throw new Error("Valor do estoque inválido.");
  const estoqueCentavos = Math.round(estoqueElegivel * 100);
  // 9,25% = 925 / 10.000, arredondado ao centavo.
  const creditoCentavos = Math.round((estoqueCentavos * 925) / 10_000);
  const parcela = Math.floor(creditoCentavos / PARCELAS_CREDITO_ESTOQUE);
  const parcelasCentavos = Array.from({ length: PARCELAS_CREDITO_ESTOQUE }, (_, i) =>
    i === PARCELAS_CREDITO_ESTOQUE - 1 ? creditoCentavos - parcela * (PARCELAS_CREDITO_ESTOQUE - 1) : parcela,
  );
  return { estoqueCentavos, creditoCentavos, parcelasCentavos };
}

/** Quem pode usar a conta, em linguagem simples. "aplica" = a regra foi feita para esse caso. */
export function quemTemDireito(regime: RegimeEm2026): { aplica: boolean; texto: string } {
  switch (regime) {
    case "presumido":
      return {
        aplica: true,
        texto:
          "É o caso principal da lei: empresa que estava no PIS/Cofins cumulativo em 31/12/2026 (em geral, o lucro presumido) e passa a pagar CBS no regime regular em 2027.",
      };
    case "real":
      return {
        aplica: true,
        texto:
          "No lucro real, o crédito vale só para a parte do estoque que não deu crédito de PIS/Cofins: receitas que ficavam no regime cumulativo e alguns produtos monofásicos ou com substituição tributária listados na lei. Informe só essa parte, conferida com o contador.",
      };
    case "simples":
      return {
        aplica: false,
        texto:
          "Suposição: a regra foi feita para quem passa ao regime regular da CBS. Quem continua com a CBS dentro do DAS não usa este crédito. Se a sua empresa optou por recolher CBS e IBS por fora, pergunte ao contador.",
      };
    case "mei":
      return { aplica: false, texto: "O MEI paga um valor fixo por mês e não apura CBS, então não usa este crédito." };
  }
}
