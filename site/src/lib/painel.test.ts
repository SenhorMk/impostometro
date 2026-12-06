import { test } from "node:test";
import assert from "node:assert/strict";
import type { CalculoSalvo, DetalheXml } from "./historico.ts";
import {
  calculosParaOPainel, coberturaDoMes, diferenca, notasDoPainel, planilhaDoMes, produtosDoMes, resumoPorMes, somarMeses,
  type CalculoComDetalhe,
} from "./painel.ts";

type ItemTeste = { numero: number; descricao: string; ncm: string; base: number; cbs: number; ibs: number; ok?: boolean; mensagem?: string };
type NotaTeste = { chave: string; data: string; numero?: string; itens: ItemTeste[] };

function calculo(id: string, criadoEm: string, notas: NotaTeste[], extra: Partial<DetalheXml> = {}): CalculoComDetalhe {
  const detalhe: DetalheXml = {
    tipo: "xml",
    notas: notas.map((n) => {
      const ok = n.itens.filter((i) => i.ok !== false);
      return {
        chave: n.chave,
        dataCalculo: n.data,
        itens: n.itens.map((i) =>
          i.ok === false
            ? { numero: i.numero, estado: "NAO_CALCULADO", ok: false, mensagem: i.mensagem }
            : { numero: i.numero, estado: "CALCULADO", ok: true, baseCentavos: i.base, cbsCentavos: i.cbs, ibsCentavos: i.ibs },
        ),
        totais: {
          baseCentavos: ok.reduce((s, i) => s + i.base, 0),
          cbsCentavos: ok.reduce((s, i) => s + i.cbs, 0),
          ibsCentavos: ok.reduce((s, i) => s + i.ibs, 0),
          itensCalculados: ok.length,
          itensComErro: n.itens.length - ok.length,
        },
      };
    }),
    lidas: notas.map((n) => ({
      chave: n.chave, modelo: "NF-e", numero: n.numero ?? "1", serie: "1", data: n.data, municipio: 3550308, uf: "SP",
      itens: n.itens.map((i) => ({
        numero: i.numero, descricao: i.descricao, ncm: i.ncm, cfop: "5102", quantidade: "1", unidade: "UN",
        baseCentavos: i.base, origemBase: "nota" as const, cst: "000", cClassTrib: "000001",
      })),
    })),
    ...extra,
  };
  const datas = notas.map((n) => n.data).sort();
  const c: CalculoSalvo = {
    id, criado_em: criadoEm, origem: "xml", titulo: `${notas.length} notas`, base_centavos: 0, cbs_centavos: 0, ibs_centavos: 0,
    itens_calculados: 0, itens_com_erro: 0, versao_motor: "1.7.2", versao_tabela_motor: "db1", versao_tabela_aliquotas: "2027-v1",
    periodo_inicio: datas[0] ?? null, periodo_fim: datas.at(-1) ?? null,
  };
  return { calculo: c, detalhe };
}

const A = "1".repeat(44);
const B = "2".repeat(44);
const C = "3".repeat(44);

test("a mesma nota em dois cálculos entra uma vez, valendo o mais recente", () => {
  const antigo = calculo("c1", "2027-02-05T10:00:00Z", [
    { chave: A, data: "2027-01-10", itens: [{ numero: 1, descricao: "Pão", ncm: "19059090", base: 10000, cbs: 1000, ibs: 10 }] },
  ]);
  const revisao = calculo("c2", "2027-02-06T10:00:00Z", [
    { chave: A, data: "2027-01-10", itens: [{ numero: 1, descricao: "Pão", ncm: "19059090", base: 10000, cbs: 400, ibs: 4 }] },
  ]);
  const p = notasDoPainel([antigo, revisao]);
  assert.equal(p.notas.length, 1);
  assert.equal(p.notas[0].calculoId, "c2");
  assert.equal(p.notas[0].cbsCentavos, 400);
  assert.equal(p.substituidas, 1);
});

test("o mês vem da data da nota, não do dia do cálculo, e meses vazios no meio aparecem zerados", () => {
  const lote = calculo("c1", "2027-04-01T10:00:00Z", [
    { chave: A, data: "2027-01-31", itens: [{ numero: 1, descricao: "X", ncm: "11111111", base: 1000, cbs: 112, ibs: 1 }] },
    { chave: B, data: "2027-03-01", itens: [{ numero: 1, descricao: "X", ncm: "11111111", base: 2000, cbs: 224, ibs: 2 }] },
  ]);
  const meses = resumoPorMes(notasDoPainel([lote]).notas);
  assert.deepEqual(meses.map((m) => m.mes), ["2027-01", "2027-02", "2027-03"]);
  assert.equal(meses[0].totalCentavos, 113);
  assert.equal(meses[1].notas, 0);
  assert.equal(meses[1].cargaPercentual, null);
  assert.equal(meses[2].baseCentavos, 2000);
  assert.equal(meses[2].cargaPercentual, (226 / 2000) * 100);
});

test("item não calculado fica fora da soma e aparece com o motivo", () => {
  const lote = calculo("c1", "2027-02-01T10:00:00Z", [
    {
      chave: A, data: "2027-01-10",
      itens: [
        { numero: 1, descricao: "Pão", ncm: "19059090", base: 1000, cbs: 100, ibs: 1 },
        { numero: 2, descricao: "Bolo", ncm: "19052090", base: 5000, cbs: 0, ibs: 0, ok: false, mensagem: "Sem alíquota" },
      ],
    },
  ]);
  const p = notasDoPainel([lote]);
  const [m] = resumoPorMes(p.notas);
  assert.equal(m.baseCentavos, 1000);
  assert.equal(m.itensNaoCalculados, 1);
  const cob = coberturaDoMes([lote], p, "2027-01");
  assert.equal(cob.notasComItemNaoCalculado, 1);
  assert.deepEqual(cob.itensNaoCalculados, [{ motivo: "Sem alíquota", quantidade: 1 }]);
  const bolo = produtosDoMes(p.notas, "2027-01").find((x) => x.descricao === "Bolo")!;
  assert.equal(bolo.itensNaoCalculados, 1);
  assert.equal(bolo.totalCentavos, 0);
});

test("produtos: mesma descrição (sem acento/maiúscula) e mesmo NCM somam juntos; ordem pelo imposto", () => {
  const lote = calculo("c1", "2027-02-01T10:00:00Z", [
    { chave: A, data: "2027-01-10", itens: [
      { numero: 1, descricao: "Pão francês", ncm: "19059090", base: 1000, cbs: 100, ibs: 0 },
      { numero: 2, descricao: "Café", ncm: "09012100", base: 9000, cbs: 900, ibs: 0 },
    ] },
    { chave: B, data: "2027-01-11", itens: [{ numero: 1, descricao: "PAO  FRANCES", ncm: "19059090", base: 1000, cbs: 100, ibs: 0 }] },
    { chave: C, data: "2027-02-11", itens: [{ numero: 1, descricao: "Café", ncm: "09012100", base: 1, cbs: 1, ibs: 0 }] },
  ]);
  const prods = produtosDoMes(notasDoPainel([lote]).notas, "2027-01");
  assert.equal(prods.length, 2);
  assert.equal(prods[0].descricao, "Café");
  assert.equal(prods[0].participacao, 900 / 1100 * 100);
  assert.equal(prods[1].itens, 2);
  assert.equal(prods[1].totalCentavos, 200);
});

test("cálculo guardado só com totais não vira nota e é avisado no mês dele", () => {
  const grande: CalculoComDetalhe = { ...calculo("g", "2027-02-01T10:00:00Z", []), detalhe: null };
  grande.calculo.periodo_inicio = "2027-01-01";
  grande.calculo.periodo_fim = "2027-01-31";
  const p = notasDoPainel([grande]);
  assert.equal(p.notas.length, 0);
  assert.equal(coberturaDoMes([grande], p, "2027-01").semDetalhe.length, 1);
  assert.equal(coberturaDoMes([grande], p, "2027-02").semDetalhe.length, 0);
});

test("notas fora da importação aparecem no mês das notas que o lote trouxe", () => {
  const lote = calculo(
    "c1", "2027-02-01T10:00:00Z",
    [{ chave: A, data: "2027-01-10", itens: [{ numero: 1, descricao: "X", ncm: "11111111", base: 1, cbs: 1, ibs: 0 }] }],
    { cobertura: { resumo: "", parcial: true, motivos: [], fora: [{ motivo: "cancelada", nome: "1 nota cancelada", quantidade: 1, numeros: ["7"] }] } },
  );
  const p = notasDoPainel([lote]);
  const cob = coberturaDoMes([lote], p, "2027-01");
  assert.equal(cob.porCalculo.length, 1);
  assert.equal(cob.porCalculo[0].fora[0].nome, "1 nota cancelada");
  assert.equal(coberturaDoMes([lote], p, "2027-02").porCalculo.length, 0);
});

test("rascunho: nota com classificação sugerida e não confirmada é contada", () => {
  const lote = calculo(
    "c1", "2027-02-01T10:00:00Z",
    [{ chave: A, data: "2027-01-10", itens: [{ numero: 1, descricao: "X", ncm: "11111111", base: 1, cbs: 1, ibs: 0 }] }],
    { premissas: { revisao: 1, confirmadoEm: null, itensDaNota: 0, itensConfirmados: 0, itensSugeridos: 1, itensBaseEstimada: 0, classificacoes: {} } },
  );
  assert.equal(resumoPorMes(notasDoPainel([lote]).notas)[0].notasRascunho, 1);
});

test("diferença entre meses e mês anterior zerado", () => {
  assert.deepEqual(diferenca(1100, 1000), { centavos: 100, percentual: 10 });
  assert.deepEqual(diferenca(500, 0), { centavos: 500, percentual: null });
  assert.equal(somarMeses("2027-01", -1), "2026-12");
  assert.equal(somarMeses("2026-12", 13), "2028-01");
});

test("só lê o resultado completo dos cálculos de XML dos últimos 13 meses", () => {
  const velho = calculo("v", "2025-01-02T10:00:00Z", [{ chave: A, data: "2025-01-01", itens: [] }]).calculo;
  const novo = calculo("n", "2027-02-02T10:00:00Z", [{ chave: B, data: "2027-01-05", itens: [] }]).calculo;
  const manual = { ...novo, id: "m", origem: "manual" as const };
  assert.deepEqual(calculosParaOPainel([velho, novo, manual]).map((c) => c.id), ["n"]);
});

test("planilha do mês: totais, produtos e notas, com códigos protegidos para o Excel", () => {
  const lote = calculo("c1", "2027-02-01T10:00:00Z", [
    { chave: A, data: "2027-01-10", numero: "15", itens: [{ numero: 1, descricao: "=Pão", ncm: "01022990", base: 12345, cbs: 1383, ibs: 12 }] },
  ]);
  const csv = planilhaDoMes(notasDoPainel([lote]).notas, "2027-01");
  assert.ok(csv.startsWith("﻿Painel de janeiro de 2027"));
  assert.match(csv, /Notas;1;Base \(R\$\);123,45;CBS \(R\$\);13,83;IBS \(R\$\);0,12;CBS \+ IBS \(R\$\);13,95/);
  assert.match(csv, /'=Pão;="01022990"/);
  assert.match(csv, new RegExp(`="${A}"`));
});


test("NFS-e preserva o NBS no painel e na planilha do mês", () => {
  const c = calculo("servico", "2027-04-05T10:00:00Z", [
    { chave: "9".repeat(50), data: "2027-03-10", itens: [{ numero: 1, descricao: "Software", ncm: "", base: 98000, cbs: 10976, ibs: 98 }] },
  ]);
  c.detalhe!.lidas[0].modelo = "NFS-e";
  c.detalhe!.lidas[0].itens[0].nbs = "115021000";
  const p = notasDoPainel([c]);
  assert.equal(p.notas[0].itens[0].ncm, "115021000");
  const csv = planilhaDoMes(p.notas, "2027-03");
  assert.match(csv, /NCM\/NBS/);
  assert.match(csv, /115021000/);
  assert.equal(resumoPorMes(p.notas)[0].totalCentavos, 11074);
});
