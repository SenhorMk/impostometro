/**
 * T50: as notas fictícias da demonstração passam pela leitura e pelo preparo de verdade
 * e mostram o que um mês real tem (cancelada, repetida, item sem NCM). O cálculo em si é o
 * do lote (lote.ts) e é conferido no build da página /demonstracao.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { arquivosDaDemonstracao, EMPRESA_DEMONSTRACAO } from "./exemplos-nfe/demonstracao.ts";
import { juntarResultado, pedidoDaNota } from "./lote-pedidos.ts";
import { lerNota, type NotaLida } from "./nfe.ts";
import { aplicarClassificacoes, resumirPremissas } from "./premissas.ts";
import { prepararAnalise } from "./preparo.ts";

function preparar() {
  const lidas: NotaLida[] = [];
  for (const a of arquivosDaDemonstracao()) {
    const r = lerNota(a.nome, a.texto);
    assert.ok(r.ok, `arquivo ${a.nome} deveria ser lido: ${r.ok ? "" : r.motivo}`);
    lidas.push(r.nota);
  }
  return { lidas, preparo: prepararAnalise({ lidas, limiteNotas: 500 }) };
}

test("demonstração: todas as notas são da empresa fictícia, em janeiro de 2027", () => {
  const { lidas, preparo } = preparar();
  assert.equal(lidas.length, 7);
  for (const n of lidas) {
    assert.equal(n.emitente, EMPRESA_DEMONSTRACAO.cnpj);
    assert.match(n.data, /^2027-01-/);
    assert.equal(n.chave.length, 44);
  }
  assert.equal(preparo.escopo.periodo, "2027-01");
});

test("demonstração: cancelada e repetida ficam de fora com o motivo", () => {
  const { preparo } = preparar();
  assert.equal(preparo.aceitas.length, 5);
  assert.deepEqual(preparo.fora.map((f) => f.motivo).sort(), ["cancelada", "repetida"]);
  assert.equal(preparo.parcial, false);
});

test("demonstração: classificações vêm da nota (não é rascunho) e o item sem NCM não vai para a calculadora", () => {
  const { preparo } = preparar();
  const notas = aplicarClassificacoes(preparo.aceitas, () => "", false);
  const p = resumirPremissas(notas, 1, null);
  assert.equal(p.itensSugeridos, 0);
  assert.equal(p.itensBaseEstimada, 0);

  const comItemSemNcm = notas.find((n) => n.itens.some((i) => !i.ncm))!;
  const pedido = pedidoDaNota(comItemSemNcm, 0);
  assert.equal(pedido.itens.length, comItemSemNcm.itens.length - 1);
  const junto = juntarResultado(comItemSemNcm, null);
  const numeroSemNcm = comItemSemNcm.itens.find((i) => !i.ncm)!.numero;
  const semNcm = junto.itens.find((i) => i.numero === numeroSemNcm)!;
  assert.equal(semNcm.ok, false);
  assert.match(semNcm.mensagem!, /não informa o NCM/);
});
