/**
 * Crédito presumido de CBS sobre o estoque (LC 214, art. 381): conta e parcelas.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { creditoDoEstoque, quemTemDireito } from "./credito-estoque.ts";

test("9,25% do estoque: R$ 200 mil viram R$ 18.500 em 12 parcelas", () => {
  const r = creditoDoEstoque(200_000);
  assert.equal(r.creditoCentavos, 1_850_000);
  assert.equal(r.parcelasCentavos.length, 12);
  assert.equal(r.parcelasCentavos.reduce((a, b) => a + b, 0), r.creditoCentavos);
  assert.equal(r.parcelasCentavos[0], 154_166);
  assert.equal(r.parcelasCentavos[11], 154_174);
});

test("parcelas sempre somam o crédito, ao centavo", () => {
  for (const v of [0, 0.01, 1, 99.99, 1234.56, 8_000_000, 333_333.33]) {
    const r = creditoDoEstoque(v);
    assert.equal(r.parcelasCentavos.reduce((a, b) => a + b, 0), r.creditoCentavos, String(v));
    assert.ok(r.parcelasCentavos.every((p) => p >= 0));
  }
});

test("R$ 8 milhões: R$ 740 mil de crédito (exemplo publicado)", () => {
  assert.equal(creditoDoEstoque(8_000_000).creditoCentavos, 74_000_000);
});

test("valor inválido é recusado", () => {
  assert.throws(() => creditoDoEstoque(-1));
  assert.throws(() => creditoDoEstoque(Number.NaN));
});

test("MEI e Simples não usam a conta; presumido e real usam", () => {
  assert.equal(quemTemDireito("presumido").aplica, true);
  assert.equal(quemTemDireito("real").aplica, true);
  assert.equal(quemTemDireito("simples").aplica, false);
  assert.equal(quemTemDireito("mei").aplica, false);
});
