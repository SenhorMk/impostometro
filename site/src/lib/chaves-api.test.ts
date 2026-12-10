/** T68: chaves da API (formato, resumo, leitura do cabeçalho, métricas) e a porta das rotas /api/v1. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { erroDeChave, responder } from "./agentes-http.ts";
import { documentoOpenApi } from "./agentes-openapi.ts";
import { chaveDoPedido, chaveValida, gerarChave, prefixoDaChave, resumirUso, resumoDaChave, usoPorDia, validarNomeDaChave } from "./chaves-api.ts";

const pedido = (cabecalhos: Record<string, string> = {}) => new Request("https://x.test/api/v1/aliquotas", { headers: { "x-real-ip": "198.51.100.7", ...cabecalhos } });

test("chave: formato, prefixo e resumo sha-256", async () => {
  const a = gerarChave();
  const b = gerarChave();
  assert.ok(chaveValida(a), a);
  assert.notEqual(a, b);
  assert.equal(prefixoDaChave(a).length, 9);
  assert.match(prefixoDaChave(a), /^cr_[A-Za-z0-9_-]{6}$/, "igual à regra do banco");
  assert.match(await resumoDaChave(a), /^[0-9a-f]{64}$/);
  assert.equal(await resumoDaChave("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("chave: lida de X-Api-Key ou Authorization: Bearer; token de outro tipo é ignorado", () => {
  const c = gerarChave();
  assert.equal(chaveDoPedido(pedido({ "x-api-key": c })), c);
  assert.equal(chaveDoPedido(pedido({ authorization: `Bearer ${c}` })), c);
  assert.equal(chaveDoPedido(pedido({ authorization: "Bearer eyJ.abc.def" })), null);
  assert.equal(chaveDoPedido(pedido()), null);
  assert.equal(chaveDoPedido(pedido({ "x-api-key": "cr_curta" })), "invalida");
});

test("chave: nome validado", () => {
  assert.deepEqual(validarNomeDaChave("  ERP   da loja "), { nome: "ERP da loja" });
  assert.ok("erro" in validarNomeDaChave(""));
  assert.ok("erro" in validarNomeDaChave("x".repeat(61)));
});

test("uso: soma por chave e por dia (30 dias, dias vazios zerados)", () => {
  const linhas = [
    { chave_id: "k1", dia: "2027-03-10", rota: "simular", pedidos: 5, erros: 1 },
    { chave_id: "k1", dia: "2027-03-10", rota: "aliquotas", pedidos: 2, erros: 0 },
    { chave_id: "k2", dia: "2027-03-12", rota: "simular", pedidos: 3, erros: 0 },
  ];
  const r = resumirUso(linhas);
  assert.deepEqual(r.get("k1"), { pedidos: 7, erros: 1, porRota: { simular: 5, aliquotas: 2 }, diasComUso: 1 });
  const dias = usoPorDia(linhas, "2027-03-12", 5);
  assert.deepEqual(dias.map((d) => d.dia), ["2027-03-08", "2027-03-09", "2027-03-10", "2027-03-11", "2027-03-12"]);
  assert.deepEqual(dias.map((d) => d.pedidos), [0, 0, 7, 0, 3]);
});

test("respostas: com chave não vão para o cache público (senão o uso não seria contado)", () => {
  assert.match(responder({ ok: true }, "uma-hora").headers.get("cache-control") ?? "", /s-maxage/);
  const comChave = responder({ ok: true }, "uma-hora", { limite: 1200 });
  assert.equal(comChave.headers.get("cache-control"), "private, max-age=600");
  assert.equal(comChave.headers.get("x-limite-por-minuto"), "1200");
  assert.equal(erroDeChave(401, "CHAVE_INVALIDA", "x").status, 401);
});

test("OpenAPI descreve a chave como opcional em todas as rotas", () => {
  const doc = documentoOpenApi() as unknown as { paths: Record<string, Record<string, { security: unknown[] }>>; components: { securitySchemes: Record<string, unknown> } };
  assert.ok(doc.components.securitySchemes.chave);
  for (const caminho of Object.values(doc.paths)) for (const op of Object.values(caminho)) assert.deepEqual(op.security[0], {}, "sem chave também vale");
});
