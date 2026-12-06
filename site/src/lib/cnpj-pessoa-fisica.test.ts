/**
 * Teste "Preciso de CNPJ em 2027?": limites da lei nas bordas.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITES, precisoDeCnpj } from "./cnpj-pessoa-fisica.ts";

test("autônomo: abaixo de R$ 40,5 mil é nanoempreendedor; a partir dele entra", () => {
  assert.equal(precisoDeCnpj({ atividade: "autonomo", receitaAno: 40_499 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "autonomo", receitaAno: LIMITES.nanoempreendedor }).situacao, "entra");
  assert.equal(precisoDeCnpj({ atividade: "autonomo", receitaAno: 120_000 }).situacao, "entra");
});

test("autônomo abaixo do limite que opta pelo regime regular entra", () => {
  assert.equal(precisoDeCnpj({ atividade: "autonomo", receitaAno: 10_000, optouRegimeRegular: true }).situacao, "entra");
});

test("aplicativo: conta 25% do bruto (R$ 162 mil brutos = R$ 40,5 mil)", () => {
  assert.equal(precisoDeCnpj({ atividade: "aplicativo", receitaAno: 100_000 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "aplicativo", receitaAno: 161_999 }).situacao, "nao-entra");
  const r = precisoDeCnpj({ atividade: "aplicativo", receitaAno: 162_000 });
  assert.equal(r.situacao, "entra");
  assert.match(r.explicacao[0], /25%/);
});

test("aluguel: precisa das duas condições juntas", () => {
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 5, receitaAno: 200_000 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 1, receitaAno: 300_000 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 3, receitaAno: 500_000 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 4, receitaAno: 240_000 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 4, receitaAno: 240_001 }).situacao, "entra");
});

test("aluguel: no próprio ano, acima de R$ 288 mil com mais de 3 imóveis", () => {
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 4, receitaAno: 100_000, receitaAnoCorrente: 288_001 }).situacao, "entra");
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 2, receitaAno: 100_000, receitaAnoCorrente: 400_000 }).situacao, "nao-entra");
});

test("venda de imóveis: mais de 3 comprados há menos de 5 anos, ou mais de 1 construído", () => {
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 3 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 4 }).situacao, "entra");
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 0, imoveisConstruidos: 1 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 0, imoveisConstruidos: 2 }).situacao, "entra");
});

test("produtor rural: a partir de R$ 3,6 milhões, ou por opção", () => {
  assert.equal(precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 3_599_999 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 3_600_000 }).situacao, "entra");
  assert.equal(precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 500_000, optouRegimeRegular: true }).situacao, "entra");
});

test("quem já tem CNPJ ou não tem atividade própria", () => {
  assert.equal(precisoDeCnpj({ atividade: "mei" }).situacao, "ja-tem-cnpj");
  assert.equal(precisoDeCnpj({ atividade: "empresa" }).situacao, "ja-tem-cnpj");
  assert.equal(precisoDeCnpj({ atividade: "sem-atividade" }).situacao, "nao-entra");
});

test("sem a resposta necessária não chuta: pede o dado", () => {
  assert.equal(precisoDeCnpj({ atividade: "autonomo" }).situacao, "falta-resposta");
  assert.equal(precisoDeCnpj({ atividade: "autonomo", receitaAno: Number.NaN }).situacao, "falta-resposta");
  assert.equal(precisoDeCnpj({ atividade: "autonomo", receitaAno: -1 }).situacao, "falta-resposta");
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 5 }).situacao, "falta-resposta");
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis" }).situacao, "falta-resposta");
});

test("toda resposta de quem entra diz que o CNPJ não vira empresa e tem base legal", () => {
  for (const r of [
    precisoDeCnpj({ atividade: "autonomo", receitaAno: 90_000 }),
    precisoDeCnpj({ atividade: "aluguel", imoveis: 6, receitaAno: 400_000 }),
    precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 5 }),
    precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 5_000_000 }),
  ]) {
    assert.equal(r.situacao, "entra");
    assert.ok(r.explicacao.some((p) => p.includes("não transforma você em empresa")));
    assert.ok(r.base.length > 0);
    assert.ok(r.passos.some((p) => p.includes("contador")));
  }
});
