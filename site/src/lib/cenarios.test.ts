/**
 * T36: comparação de cenários. Amostras sintéticas com valores conhecidos.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ItemCalculado, NotaCalculada } from "./lote.ts";
import type { NotaLida } from "./nfe.ts";
import { compararCenarios, mudancasDoItem, totaisDoCenario, type Cenario } from "./cenarios.ts";
import { planilhaDaComparacao } from "./planilha.ts";

const V1 = { versaoMotor: "1.7.2", versaoTabelaMotor: "V0073", versaoTabelaAliquotas: "2026-11-25" };
const ALIQ = { cbs: 8.8, ibsEstadual: 0.1, ibsMunicipal: 0, status: "provisorio" };

type ItemSpec = { base: number; cbs?: number; ibs?: number; classe?: string; erro?: string };

function nota(numero: number, itens: ItemSpec[], dataCalculo = "2027-03-10", aliquotas = ALIQ): { lida: NotaLida; calc: NotaCalculada } {
  const chave = String(numero).padStart(44, "3");
  const lida: NotaLida = {
    arquivo: `n${numero}.xml`, chave, modelo: "NF-e", numero: String(numero), serie: "1", data: "2027-03-10", municipio: 3550308, uf: "SP",
    itens: itens.map((s, k) => ({
      numero: k + 1, descricao: `Produto ${k + 1}`, ncm: "61091000", cfop: "5102", quantidade: "1", unidade: "UN", baseCentavos: s.base,
      origemBase: "nota", cst: null, cClassTrib: null, classificacaoUsada: s.classe ?? "000001", origemClassificacao: "confirmada",
    })),
    avisos: [], emitente: "12345678000190", autorizacao: { situacao: "autorizada", codigo: "100" },
  };
  const calcItens: ItemCalculado[] = itens.map((s, k) =>
    s.erro
      ? { numero: k + 1, estado: "NAO_IMPLEMENTADO", ok: false, mensagem: s.erro }
      : { numero: k + 1, estado: "CALCULADO", ok: true, baseCentavos: s.base, cbsCentavos: s.cbs ?? Math.round(s.base * 0.088), ibsCentavos: s.ibs ?? Math.round(s.base * 0.001) },
  );
  const ok = calcItens.filter((i) => i.ok);
  return {
    lida,
    calc: {
      chave, dataCalculo, aliquotas, itens: calcItens,
      totais: {
        baseCentavos: ok.reduce((s, i) => s + (i.baseCentavos ?? 0), 0),
        cbsCentavos: ok.reduce((s, i) => s + (i.cbsCentavos ?? 0), 0),
        ibsCentavos: ok.reduce((s, i) => s + (i.ibsCentavos ?? 0), 0),
        itensCalculados: ok.length,
        itensComErro: calcItens.length - ok.length,
      },
    },
  };
}

function cenario(nome: string, pares: { lida: NotaLida; calc: NotaCalculada }[], versoes = V1): Cenario {
  return { nome, calculadoEm: "2027-04-02T12:00:00Z", lote: { notas: pares.map((p) => p.calc), ...versoes }, notas: pares.map((p) => p.lida) };
}

/** Os grupos explicam a diferença total, ao centavo. */
function reconcilia(c: ReturnType<typeof compararCenarios>) {
  assert.equal(c.grupos.reduce((s, g) => s + g.diferencaCentavos, 0), c.diferenca.totalCentavos, "grupos somam a diferença total");
  assert.equal(c.alternativo.totais.totalCentavos - c.original.totais.totalCentavos, c.diferenca.totalCentavos);
}

test("cenários iguais: diferença zero, nenhum item listado", () => {
  const a = cenario("Revisão 1", [nota(1, [{ base: 10000 }, { base: 5000 }])]);
  const b = cenario("Revisão 2", [nota(1, [{ base: 10000 }, { base: 5000 }])]);
  const c = compararCenarios(a, b);
  assert.equal(c.diferenca.totalCentavos, 0);
  assert.equal(c.percentual, 0);
  assert.ok(c.mesmasNotas);
  assert.deepEqual(c.itens, []);
  assert.deepEqual(c.mudancasGerais, []);
  reconcilia(c);
});

test("uma classificação alterada: diferença atribuída à classificação, em reais e em %", () => {
  // Item 2 passa de tributação integral para redução de 60% (CBS 8,8% × 0,4 = 3,52%).
  const a = cenario("Revisão 1", [nota(1, [{ base: 10000 }, { base: 10000 }])]);
  const b = cenario("Revisão 2", [nota(1, [{ base: 10000 }, { base: 10000, classe: "200003", cbs: 352, ibs: 4 }])]);
  const c = compararCenarios(a, b);
  assert.equal(c.original.totais.totalCentavos, 1780); // (880 + 10) × 2
  assert.equal(c.alternativo.totais.totalCentavos, 1246); // 890 + 356
  assert.equal(c.diferenca.totalCentavos, -534);
  assert.equal(c.percentual!.toFixed(2), "-30.00");
  assert.deepEqual(c.grupos.map((g) => [g.grupo, g.itens, g.diferencaCentavos]), [["classificacao", 1, -534], ["sem_mudanca", 1, 0]]);
  assert.equal(c.itens.length, 1);
  assert.equal(mudancasDoItem(c.itens[0]), "classificação 000001 → 200003");
  assert.match(c.mudancasGerais.join(" "), /Classificação diferente em 1 item/);
  reconcilia(c);
});

test("o cenário original não é alterado pela comparação", () => {
  const a = cenario("Revisão 1", [nota(1, [{ base: 10000 }])]);
  const b = cenario("Revisão 2", [nota(1, [{ base: 10000, classe: "200003", cbs: 352, ibs: 4 }])]);
  const antes = JSON.stringify(a);
  compararCenarios(a, b);
  assert.equal(JSON.stringify(a), antes);
});

test("versão distinta da calculadora: aparece como mudança geral e grupo próprio", () => {
  const a = cenario("Cálculo de março", [nota(1, [{ base: 10000 }])]);
  const b = cenario("Cálculo de abril", [nota(1, [{ base: 10000, cbs: 900 }])], { ...V1, versaoMotor: "1.8.0" });
  const c = compararCenarios(a, b);
  assert.deepEqual(c.grupos.map((g) => g.grupo), ["versao"]);
  assert.match(c.mudancasGerais[0], /calculadora 1\.7\.2.*→.*calculadora 1\.8\.0/);
  reconcilia(c);
});

test("data e alíquotas diferentes no mesmo item vão para 'mais de uma mudança', sem dividir a diferença", () => {
  const a = cenario("Original", [nota(1, [{ base: 10000 }], "2027-03-10")]);
  const b = cenario("Novo", [nota(1, [{ base: 10000, cbs: 930 }], "2027-01-01", { ...ALIQ, cbs: 9.3 })]);
  const c = compararCenarios(a, b);
  assert.equal(c.itens[0].grupo, "varias");
  assert.deepEqual(c.itens[0].causas, ["data", "aliquotas"]);
  assert.ok(c.mudancasGerais.some((m) => /Data do cenário: 10\/03\/2027 → 01\/01\/2027/.test(m)));
  assert.ok(c.avisos.some((x) => /mais de uma coisa/.test(x)));
  reconcilia(c);
});

test("cobertura diferente: nota a mais ou a menos é venda diferente, separada da premissa", () => {
  const a = cenario("Original", [nota(1, [{ base: 10000 }]), nota(2, [{ base: 20000 }])]);
  const b = cenario("Novo", [nota(1, [{ base: 10000, classe: "200003", cbs: 352, ibs: 4 }]), nota(3, [{ base: 5000 }])]);
  const c = compararCenarios(a, b);
  assert.equal(c.mesmasNotas, false);
  assert.deepEqual(c.notasSoNoOriginal, ["NF-e 2 série 1"]);
  assert.deepEqual(c.notasSoNoAlternativo, ["NF-e 3 série 1"]);
  const g = Object.fromEntries(c.grupos.map((x) => [x.grupo, x.diferencaCentavos]));
  assert.equal(g.classificacao, 356 - 890);
  assert.equal(g.nota_so_no_original, -(1760 + 20));
  assert.equal(g.nota_so_no_alternativo, 440 + 5);
  assert.ok(c.avisos.some((x) => /não têm as mesmas notas.*não de premissa, de regra nem da reforma/.test(x)));
  reconcilia(c);
});

test("item calculado só num cenário: diferença não comparável, mas a soma ainda reconcilia", () => {
  const a = cenario("Original", [nota(1, [{ base: 10000, erro: "Classificação ainda não calculada pela Receita." }, { base: 10000 }])]);
  const b = cenario("Novo", [nota(1, [{ base: 10000, classe: "000001" }, { base: 10000 }])]);
  const c = compararCenarios(a, b);
  assert.equal(c.itens[0].grupo, "calculado_so_num_lado");
  assert.equal(c.itens[0].diferencaCentavos, null);
  assert.match(mudancasDoItem(c.itens[0]), /passou a ser calculado/);
  assert.ok(c.avisos.some((x) => /só um dos cenários/.test(x)));
  assert.ok(c.avisos.some((x) => /itens não calculados \(original: 1; novo: 0\)/.test(x)));
  reconcilia(c);
});

test("base zero: sem percentual, com explicação", () => {
  const a = cenario("Original", [nota(1, [{ base: 0, cbs: 0, ibs: 0 }])]);
  const b = cenario("Novo", [nota(1, [{ base: 10000 }])]);
  const c = compararCenarios(a, b);
  assert.equal(c.percentual, null);
  assert.match(c.semPercentual!, /igual a zero/);
  reconcilia(c);
});

test("totais do cenário = soma dos totais de cada nota (sem recalcular)", () => {
  const a = cenario("Original", [nota(1, [{ base: 12345 }, { base: 1, erro: "x" }]), nota(2, [{ base: 999 }])]);
  const t = totaisDoCenario(a);
  assert.equal(t.cbsCentavos, a.lote.notas.reduce((s, n) => s + n.totais.cbsCentavos, 0));
  assert.equal(t.ibsCentavos, a.lote.notas.reduce((s, n) => s + n.totais.ibsCentavos, 0));
  assert.equal(t.itensNaoCalculados, 1);
});

test("planilha da comparação mostra os mesmos números, grupos e avisos, protegida contra fórmula", () => {
  const a = cenario("Revisão 1", [nota(1, [{ base: 10000 }, { base: 10000 }])]);
  const b = cenario("Revisão 2", [nota(1, [{ base: 10000 }, { base: 10000, classe: "200003", cbs: 352, ibs: 4 }])]);
  b.notas[0].itens[1].descricao = "=HYPERLINK(\"x\")";
  const c = compararCenarios(a, b);
  const csv = planilhaDaComparacao(c, new Date("2027-04-02T12:00:00Z"));
  assert.ok(csv.startsWith("﻿"));
  assert.match(csv, /CBS \+ IBS;17,80;12,46;-5,34/);
  assert.match(csv, /Variação de CBS \+ IBS \(%\);-30,00/);
  assert.match(csv, /Mudança de classificação;1;-5,34/);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.match(csv, /classificação 000001 → 200003/);
});
