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

test("aluguel, ano anterior: mais de 3 imóveis E receita acima de R$ 240 mil", () => {
  const al = (imoveis: number, receitaAno: number, receitaAnoCorrente = 0) => precisoDeCnpj({ atividade: "aluguel", imoveis, receitaAno, receitaAnoCorrente }).situacao;
  assert.equal(al(5, 200_000), "nao-entra");
  assert.equal(al(1, 280_000), "nao-entra");
  assert.equal(al(3, 500_000), "nao-entra");
  assert.equal(al(4, 240_000), "nao-entra");
  assert.equal(al(4, 300_000), "entra");
});

test("aluguel, próprio ano: acima de R$ 288 mil entra com qualquer número de imóveis (revisão do PR #63)", () => {
  const r = precisoDeCnpj({ atividade: "aluguel", imoveis: 1, receitaAno: 0, receitaAnoCorrente: 400_000 });
  assert.equal(r.situacao, "entra");
  assert.match(r.explicacao[0], /seja qual for o número de imóveis/);
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 0, receitaAno: 0, receitaAnoCorrente: 288_000 }).situacao, "nao-entra");
});

test("aluguel: sem a receita deste ano não conclui dispensa", () => {
  assert.equal(precisoDeCnpj({ atividade: "aluguel", imoveis: 1, receitaAno: 10_000 }).situacao, "falta-resposta");
});

test("IPCA: até 10% acima do valor da lei não conclui (o limite corrigido é maior)", () => {
  const al = (imoveis: number, receitaAno: number, receitaAnoCorrente: number) => precisoDeCnpj({ atividade: "aluguel", imoveis, receitaAno, receitaAnoCorrente }).situacao;
  assert.equal(al(4, 240_001, 0), "perto-do-limite");
  assert.equal(al(4, 264_000, 0), "perto-do-limite");
  assert.equal(al(4, 264_001, 0), "entra");
  assert.equal(al(1, 0, 300_000), "perto-do-limite");
  assert.equal(al(1, 0, 316_801), "entra");
  assert.equal(precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 3_700_000 }).situacao, "perto-do-limite");
});

test("venda: mais de 3 comprados há menos de 5 anos, ou mais de 1 construído, no ano anterior", () => {
  const v = (imoveis: number, imoveisConstruidos = 0) => precisoDeCnpj({ atividade: "venda-imoveis", imoveis, imoveisConstruidos, imoveisAnoCorrente: 0 }).situacao;
  assert.equal(v(3), "nao-entra");
  assert.equal(v(4), "entra");
  assert.equal(v(0, 1), "nao-entra");
  assert.equal(v(0, 2), "entra");
});

test("venda: os mesmos limites no próprio ano também fazem entrar (revisão do PR #63)", () => {
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 0, imoveisAnoCorrente: 4 }).situacao, "entra");
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 0, imoveisAnoCorrente: 0, imoveisConstruidosAnoCorrente: 2 }).situacao, "entra");
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 0, imoveisAnoCorrente: 3 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 0 }).situacao, "falta-resposta");
});

test("produtor rural: a partir de R$ 3,6 milhões, ou por opção", () => {
  assert.equal(precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 3_599_999 }).situacao, "nao-entra");
  assert.equal(precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 3_600_000 }).situacao, "perto-do-limite");
  assert.equal(precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 4_000_000 }).situacao, "entra");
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
    precisoDeCnpj({ atividade: "aluguel", imoveis: 6, receitaAno: 400_000, receitaAnoCorrente: 0 }),
    precisoDeCnpj({ atividade: "venda-imoveis", imoveis: 5, imoveisAnoCorrente: 0 }),
    precisoDeCnpj({ atividade: "produtor-rural", receitaAno: 5_000_000 }),
  ]) {
    assert.equal(r.situacao, "entra");
    assert.ok(r.explicacao.some((p) => p.includes("não transforma você em empresa")));
    assert.ok(r.base.length > 0);
    assert.ok(r.passos.some((p) => p.includes("contador")));
  }
});
