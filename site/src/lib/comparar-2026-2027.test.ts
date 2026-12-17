/**
 * Comparação 2026 x 2027: PIS/Cofins pela lei e diferença em centavos.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { comparar, pisCofins2026 } from "./comparar-2026-2027.ts";

test("presumido: 3,65% sem crédito", () => {
  const r = pisCofins2026("presumido", 10_000, 6_000);
  assert.equal(r.debitoCentavos, 36_500);
  assert.equal(r.creditoCentavos, 0);
  assert.equal(r.aPagarCentavos, 36_500);
  assert.equal(r.percentual, 3.65);
});

test("real: 9,25% menos 9,25% das compras com crédito", () => {
  const r = pisCofins2026("real", 10_000, 4_000);
  assert.equal(r.debitoCentavos, 92_500);
  assert.equal(r.creditoCentavos, 37_000);
  assert.equal(r.aPagarCentavos, 55_500);
});

test("crédito maior que o débito não vira valor negativo", () => {
  assert.equal(pisCofins2026("real", 1_000, 5_000).aPagarCentavos, 0);
});

test("2027: CBS da venda menos CBS da compra, mais IBS; diferença contra 2026", () => {
  // valores de 2027 aqui são de teste (na tela vêm da calculadora)
  const c = comparar("presumido", 10_000, 0, { cbsVenda: 1040, ibsVenda: 10, cbsCompra: 104, ibsCompra: 1 });
  assert.equal(c.em2027.cbsAPagarCentavos, 93_600);
  assert.equal(c.em2027.ibsAPagarCentavos, 900);
  assert.equal(c.em2027.totalCentavos, 94_500);
  assert.equal(c.diferencaCentavos, 94_500 - 36_500);
});

test("sem compras, não há crédito em 2027", () => {
  const c = comparar("real", 1_000, 0, { cbsVenda: 104, ibsVenda: 1 });
  assert.equal(c.em2027.cbsCreditoCentavos, 0);
  assert.equal(c.em2027.totalCentavos, 10_500);
});
