/**
 * Imposto Seletivo no site (imposto-seletivo.ts, motor.ts e lote.ts).
 * Rodar: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularOperacao } from "../motor/observabilidade.ts";
import { avisoSeletivo, cfopDeRevenda, CLASSIFICACAO_IS_REVENDA } from "./imposto-seletivo.ts";
import { produtosComSeletivo } from "./imposto-seletivo-lista.ts";
import { calcular } from "./motor.ts";
import { calcularNota } from "./lote.ts";
import { aliquotasPara } from "./aliquotas.ts";

const DATA = "2027-03-10";
const SP = { municipio: 3550308, uf: "SP" };
const CERVEJA = "22030000";

test("a tabela oficial marca bebidas, cigarros, veículos e minerais; pão não", () => {
  for (const ncm of [CERVEJA, "22021000", "24022000", "87032100", "27090010"]) assert.ok(avisoSeletivo(ncm, DATA), ncm);
  assert.equal(avisoSeletivo("19052090", DATA), null);
  assert.deepEqual(avisoSeletivo("24022000", DATA)?.tipos, ["ad valorem", "ad rem"]);
});

test("a calculadora oficial ainda NÃO tem alíquota de Imposto Seletivo (se este teste quebrar, a Receita publicou: ligue o cálculo para quem fabrica)", () => {
  const grupos = produtosComSeletivo(DATA);
  const produtos = grupos.flatMap((g) => g.produtos);
  assert.ok(produtos.length > 50, `só ${produtos.length} produtos com IS`);
  assert.deepEqual(produtos.filter((p) => p.aliquotaPublicada).map((p) => p.ncm), []);
});

test("revenda: o número que preenche a alíquota do IS não muda nada no resultado oficial", () => {
  const pedido = (adValorem: number) => ({
    id: "t", versao: "1.0.0", dhFatoGerador: `${DATA}T10:00:00-03:00`, ...SP,
    itens: [{
      numero: 1, ncm: CERVEJA, cst: "000", cClassTrib: "000001", baseCalculo: 250, quantidade: 24, unidade: "UN",
      aliquotasNominais: { cbs: 10.4, ibsEstadual: 0.05, ibsMunicipal: 0.05, impostoSeletivo: { adValorem } },
      impostoSeletivo: { cst: "200", cClassTrib: CLASSIFICACAO_IS_REVENDA, baseCalculo: 250, quantidade: 24, unidade: "UN" },
    }],
  });
  const tribs = [0, 7, 50].map((a) => (calcularOperacao(pedido(a)).corpo as { objetos: { tribCalc: { IS: { vIS: string }; IBSCBS: unknown } }[] }).objetos[0].tribCalc);
  for (const t of tribs) assert.equal(t.IS.vIS, "0.00");
  assert.deepEqual(tribs[1].IBSCBS, tribs[0].IBSCBS);
  assert.deepEqual(tribs[2].IBSCBS, tribs[0].IBSCBS);
});

test("calcular: cerveja sem dizer revenda/fabricação pergunta; fabricação não calcula; revenda calcula a CBS e o IBS", async () => {
  const base = { tipo: "ncm" as const, codigo: CERVEJA, cClassTrib: "000001", valor: 100, ...SP, data: DATA };

  const semEscolha = await calcular(base);
  assert.equal(semEscolha.ok, false);
  if (!semEscolha.ok) {
    assert.equal(semEscolha.estado, "IMPOSTO_SELETIVO_ESCOLHER");
    assert.equal(semEscolha.impostoSeletivo?.grupo, "Bebidas alcoólicas");
  }

  const fabrica = await calcular({ ...base, seletivo: "fabricacao" });
  assert.equal(fabrica.ok, false);
  if (!fabrica.ok) assert.equal(fabrica.estado, "IMPOSTO_SELETIVO_SEM_ALIQUOTA");

  const revenda = await calcular({ ...base, seletivo: "revenda" });
  assert.equal(revenda.ok, true);
  if (!revenda.ok) return;
  const periodo = aliquotasPara(DATA)!;
  assert.equal(revenda.base, 100);
  assert.equal(revenda.cbs.valor, Math.round(periodo.cbs * 100) / 100);
  assert.equal(revenda.impostoSeletivo?.situacao, "revenda");
  assert.equal(revenda.impostoSeletivo?.cClassTrib, "200007");
  assert.ok(revenda.impostoSeletivo?.memoria?.includes("Sem Cálculo"));
});

test("calcular: produto sem Imposto Seletivo não muda", async () => {
  const r = await calcular({ tipo: "ncm", codigo: "61091000", cClassTrib: "000001", valor: 100, ...SP, data: DATA, seletivo: "revenda" });
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.impostoSeletivo, undefined);
});

test("CFOP de revenda", () => {
  for (const c of ["5102", "6102", "5405", "5403", "6106", "5104"]) assert.equal(cfopDeRevenda(c), true, c);
  for (const c of ["5101", "6101", "7102", "5949", "", undefined]) assert.equal(cfopDeRevenda(c), false, String(c));
});

test("lote: cerveja com CFOP de revenda calcula; com CFOP de fabricação fica 'não calculado'; o resto da nota segue igual", () => {
  const item = (numero: number, ncm: string, cfop: string) => ({ numero, ncm, baseCentavos: 10000, quantidade: "1", unidade: "UN", cClassTrib: "000001", cfop });
  const nota = calcularNota({ chave: "t", data: DATA, ...SP, itens: [item(1, CERVEJA, "5102"), item(2, CERVEJA, "5101"), item(3, "61091000", "5102")] });
  const [revenda, fabrica, camiseta] = nota.itens;
  assert.equal(revenda.ok, true);
  assert.equal(revenda.seletivoRevenda, true);
  assert.equal(fabrica.ok, false);
  assert.equal(fabrica.estado, "IMPOSTO_SELETIVO_SEM_ALIQUOTA");
  assert.equal(camiseta.ok, true);
  assert.equal(revenda.cbsCentavos, camiseta.cbsCentavos);
  assert.equal(nota.totais.itensCalculados, 2);
  assert.equal(nota.totais.itensComErro, 1);

  const soFabrica = calcularNota({ chave: "t2", data: DATA, ...SP, itens: [item(1, CERVEJA, "5101")] });
  assert.equal(soFabrica.itens[0].estado, "IMPOSTO_SELETIVO_SEM_ALIQUOTA");
  assert.equal(soFabrica.totais.itensComErro, 1);
});
