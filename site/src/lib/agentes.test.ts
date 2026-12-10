/**
 * T65: ferramentas públicas para sistemas e agentes (agentes.ts) e o documento OpenAPI.
 * Rodar: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buscarClassificacaoFiscal,
  compararCenarios,
  consultarAliquotas,
  consultarLegislacao,
  resolverMunicipio,
  simularTributos,
} from "./agentes.ts";
import { calcular } from "./motor.ts";
import { FERRAMENTAS } from "./agentes-ferramentas.ts";
import { documentoOpenApi } from "./agentes-openapi.ts";

const pizzaria = { valor: 1000, uf: "SP", cidade: "sao paulo", atividade: "pizzaria", data: "2027-01-15" };

test("simular_tributos: pizzaria em São Paulo dá os mesmos centavos que o motor do site", async () => {
  const r = await simularTributos(pizzaria);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.deepEqual(r.entradaUsada.municipio, { codigoIbge: 3550308, nome: "São Paulo" });
  assert.equal(r.entradaUsada.cClassTrib, "200047");
  const direto = await calcular({ tipo: "nbs", codigo: "103011000", cClassTrib: "200047", valor: 1000, municipio: 3550308, uf: "SP", data: "2027-01-15" });
  assert.equal(direto.ok, true);
  if (!direto.ok || !r.resultado.ok) return;
  assert.equal(r.resumo.totalCentavos, Math.round(direto.total * 100));
  assert.equal(r.resumo.cbsCentavos, Math.round(direto.cbs.valor * 100));
  assert.equal(r.resultado.cbs.reducao, 40);
  assert.ok(r.premissas.some((p) => p.includes("Restaurante")), "conta como entendeu a atividade");
});

test("simular_tributos: toda resposta traz transparência completa", async () => {
  const r = await simularTributos(pizzaria);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const t = r.transparencia;
  assert.match(t.calculadoraOficial.versao, /^\d+\.\d+\.\d+$/);
  assert.match(t.calculadoraOficial.commit, /^[0-9a-f]{40}$/);
  assert.ok(t.calculadoraOficial.versaoTabelas);
  assert.ok(t.tabelaAliquotas.versao);
  assert.ok(t.tabelaAliquotas.fontes.length > 0);
  assert.match(t.avisoNaoOficial, /não é um site do governo/);
  assert.ok(r.limitacoes.length > 0);
  if (r.resultado.ok) assert.ok(r.resultado.cbs.memoria?.includes("enquadramento legal"));
});

test("simular_tributos: código sem cClassTrib usa 000001 e avisa", async () => {
  const r = await simularTributos({ valor: 50, uf: "MG", municipio: 3106200, codigo: "6109.10.00" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.entradaUsada.tipo, "ncm");
  assert.equal(r.entradaUsada.codigo, "61091000");
  assert.equal(r.entradaUsada.cClassTrib, "000001");
  assert.ok(r.premissas.some((p) => p.includes("000001")));
});

test("simular_tributos: entradas ruins viram erro explicado, nunca número", async () => {
  const casos: [unknown, string][] = [
    [null, "ENTRADA_INVALIDA"],
    [{ ...pizzaria, valor: -1 }, "VALOR_INVALIDO"],
    [{ ...pizzaria, valor: "abc" }, "VALOR_INVALIDO"],
    [{ ...pizzaria, uf: "XX" }, "UF_INVALIDA"],
    [{ ...pizzaria, cidade: undefined }, "CIDADE_OBRIGATORIA"],
    [{ ...pizzaria, cidade: "Cidade Que Não Existe" }, "CIDADE_NAO_ENCONTRADA"],
    [{ ...pizzaria, municipio: 3304557 }, "MUNICIPIO_INVALIDO"], // Rio de Janeiro não é de SP
    [{ ...pizzaria, atividade: undefined }, "O_QUE_VENDE_OBRIGATORIO"],
    [{ ...pizzaria, atividade: "xyzqwe" }, "ATIVIDADE_NAO_ENCONTRADA"],
    [{ ...pizzaria, atividade: undefined, codigo: "123" }, "CODIGO_INVALIDO"],
    [{ ...pizzaria, data: "2027-02-30" }, "DATA_INVALIDA"],
    [{ ...pizzaria, cClassTrib: "12" }, "CCLASSTRIB_INVALIDO"],
  ];
  for (const [entrada, codigo] of casos) {
    const r = await simularTributos(entrada);
    assert.equal(r.ok, false, JSON.stringify(entrada));
    if (!r.ok) assert.equal(r.erro.codigo, codigo, JSON.stringify(entrada));
  }
});

test("simular_tributos: o que o motor não calcula volta como não calculado, sem valor", async () => {
  // Código que não existe na tabela oficial.
  const r = await simularTributos({ valor: 100, uf: "SP", cidade: "Campinas", codigo: "99999999" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.resultado.ok, false);
  assert.equal(r.resumo.calculado, false);
  assert.equal(r.resumo.totalCentavos, null);
  assert.ok(r.resumo.motivoNaoCalculado);
});

test("resolverMunicipio: aceita código como texto e nome sem acento", () => {
  assert.deepEqual(resolverMunicipio("SP", "3550308"), { ok: true, codigo: 3550308, nome: "São Paulo" });
  const r = resolverMunicipio("PR", undefined, "FOZ DO IGUACU");
  assert.equal(r.ok, true);
});

test("comparar_cenarios: diferença é a subtração exata dos centavos", async () => {
  const r = await compararCenarios({
    cenarios: [
      { nome: "Restaurante", valor: 1000, uf: "SP", cidade: "São Paulo", atividade: "restaurante" },
      { nome: "Salão", valor: 1000, uf: "SP", cidade: "São Paulo", atividade: "cabeleireiro" },
      { nome: "Inválido", valor: 1000, uf: "SP", cidade: "São Paulo", codigo: "99999999" },
    ],
  });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const [a, b] = r.cenarios.map((c) => (c.simulacao.ok ? c.simulacao.resumo : null));
  const d = r.diferencas[0];
  assert.equal(d.definida, true);
  if (d.definida && a && b) {
    assert.equal(d.totalCentavos, b.totalCentavos! - a.totalCentavos!);
    assert.equal(d.cbsCentavos! + d.ibsCentavos!, d.totalCentavos);
  }
  assert.equal(r.diferencas[1].definida, false, "cenário não calculado não tem diferença");
});

test("comparar_cenarios: exige de 2 a 5 cenários", async () => {
  assert.equal((await compararCenarios({ cenarios: [pizzaria] })).ok, false);
  assert.equal((await compararCenarios({ cenarios: Array(6).fill(pizzaria) })).ok, false);
});

test("consultar_aliquotas: devolve a tabela versionada com fontes", () => {
  const r = consultarAliquotas({ data: "2027-06-01" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.aliquotas.ibsTotal, Math.round((r.aliquotas.ibsEstadual + r.aliquotas.ibsMunicipal) * 10_000) / 10_000);
  assert.ok(r.fontes.length > 0);
  assert.equal(consultarAliquotas({ data: "ontem" }).ok, false);
});

test("buscar_classificacao_fiscal: acha atividade, código oficial e amplia a busca", () => {
  const r = buscarClassificacaoFiscal({ consulta: "pizzaria" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.ok(r.atividadesDoDicionario.some((a) => a.id === "restaurante"));

  const exato = buscarClassificacaoFiscal({ consulta: "61091000" });
  assert.equal(exato.ok, true);
  if (exato.ok) assert.equal(exato.codigoExato?.codigo, "61091000");

  const ampliada = buscarClassificacaoFiscal({ consulta: "pão de queijo" });
  assert.equal(ampliada.ok, true);
  if (ampliada.ok) assert.equal(ampliada.buscaAmpliada, true);

  assert.equal(buscarClassificacaoFiscal({ consulta: "a" }).ok, false);
});

test("consultar_legislacao: ficha oficial do cClassTrib com artigo e redução", () => {
  const r = consultarLegislacao({ cClassTrib: "200047" });
  assert.equal(r.ok, true);
  const ficha = r.ok && "classificacao" in r ? r.classificacao : undefined;
  assert.ok(ficha);
  assert.equal(ficha.descricao, "Bares e Restaurantes");
  assert.ok(ficha.fundamentacaoLegal.some((f) => f.startsWith("Art.")));
  assert.ok(ficha.reducoes.some((x) => x.tributo === "CBS" && x.percentualReducao === 40));

  const texto = consultarLegislacao({ consulta: "split payment" });
  assert.equal(texto.ok, true);
  assert.ok((texto.ok && "glossario" in texto ? texto.glossario?.length : 0)! > 0);

  assert.equal(consultarLegislacao({ cClassTrib: "999999" }).ok, false);
});

test("catálogo: nomes únicos, descrições e esquemas de objeto", () => {
  const nomes = FERRAMENTAS.map((f) => f.nome);
  assert.equal(new Set(nomes).size, nomes.length);
  assert.deepEqual(nomes, ["simular_tributos", "comparar_cenarios", "consultar_aliquotas", "buscar_classificacao_fiscal", "consultar_legislacao"]);
  for (const f of FERRAMENTAS) {
    assert.match(f.nome, /^[a-z_]+$/);
    assert.ok(f.descricao.length > 50);
    assert.equal(f.esquema.type, "object");
  }
});

test("OpenAPI: uma operação por ferramenta, com os mesmos nomes", () => {
  const doc = documentoOpenApi();
  assert.equal(doc.openapi, "3.1.0");
  const operacoes = Object.values(doc.paths).flatMap((p) => Object.values(p).map((o) => (o as { operationId: string }).operationId));
  assert.deepEqual(operacoes.sort(), FERRAMENTAS.map((f) => f.nome).sort());
  assert.doesNotThrow(() => JSON.stringify(doc));
});
