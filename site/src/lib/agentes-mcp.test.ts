/**
 * T65: servidor MCP público (agentes-mcp.ts), nas duas gerações do protocolo.
 * Rodar: npm test
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { LIMITE_POR_MINUTO, metodoNaoPermitido, origemAceita, tratarMcp } from "./agentes-mcp.ts";
import { zerarLimites } from "./limite.ts";

beforeEach(() => zerarLimites());

const META = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientInfo": { name: "teste", version: "1" } };

function pedido(corpo: unknown, cabecalhos: Record<string, string> = {}) {
  return new Request("https://exemplo.test/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-real-ip": "203.0.113.9", ...cabecalhos },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

function moderno(metodo: string, params: Record<string, unknown> = {}, extras: Record<string, string> = {}) {
  const cabecalhos: Record<string, string> = { "mcp-protocol-version": "2026-07-28", "mcp-method": metodo, ...extras };
  if (metodo === "tools/call" && typeof params.name === "string" && !("mcp-name" in extras)) cabecalhos["mcp-name"] = params.name;
  return pedido({ jsonrpc: "2.0", id: 1, method: metodo, params: { ...params, _meta: META } }, cabecalhos);
}

async function corpo(r: Response) {
  return (await r.json()) as { result?: Record<string, unknown>; error?: { code: number; message: string; data?: Record<string, unknown> } };
}

test("legado: initialize negocia a versão e devolve instruções", async () => {
  const r = await tratarMcp(pedido({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "x", version: "1" } } }));
  assert.equal(r.status, 200);
  const { result } = await corpo(r);
  assert.equal(result?.protocolVersion, "2025-06-18");
  assert.deepEqual(result?.capabilities, { tools: { listChanged: false } });
  assert.match(String(result?.instructions), /não calcule impostos por conta própria/);
  assert.equal(r.headers.get("mcp-session-id"), null, "sem sessão");

  const desconhecida = await corpo(await tratarMcp(pedido({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } })));
  assert.equal(desconhecida.result?.protocolVersion, "2025-11-25");
});

test("legado: notificação recebe 202 sem corpo", async () => {
  const r = await tratarMcp(pedido({ jsonrpc: "2.0", method: "notifications/initialized" }));
  assert.equal(r.status, 202);
  assert.equal(await r.text(), "");
});

test("legado: tools/list e tools/call de simular_tributos", async () => {
  const lista = await corpo(await tratarMcp(pedido({ jsonrpc: "2.0", id: 3, method: "tools/list" }, { "mcp-protocol-version": "2025-11-25" })));
  const tools = lista.result?.tools as { name: string; annotations: { readOnlyHint: boolean } }[];
  assert.equal(tools.length, 5);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint));

  const r = await tratarMcp(pedido({
    jsonrpc: "2.0", id: 4, method: "tools/call",
    params: { name: "simular_tributos", arguments: { valor: 1000, uf: "SP", cidade: "São Paulo", atividade: "pizzaria", data: "2027-01-15" } },
  }));
  const { result } = await corpo(r);
  assert.equal(result?.isError, false);
  const dados = result?.structuredContent as { resumo: { totalCentavos: number }; transparencia: unknown };
  assert.ok(dados.resumo.totalCentavos > 0);
  assert.ok(dados.transparencia);
  const texto = (result?.content as { type: string; text: string }[])[0];
  assert.equal(texto.type, "text");
  assert.deepEqual(JSON.parse(texto.text), dados);
});

test("erro de entrada da ferramenta vem como isError, não como erro de protocolo", async () => {
  const { result, error } = await corpo(await tratarMcp(pedido({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "simular_tributos", arguments: { valor: 10 } } })));
  assert.equal(error, undefined);
  assert.equal(result?.isError, true);
});

test("ferramenta desconhecida e método desconhecido", async () => {
  const f = await corpo(await tratarMcp(pedido({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "apagar_tudo" } })));
  assert.equal(f.error?.code, -32602);
  const m = await tratarMcp(moderno("coisa/estranha"));
  assert.equal(m.status, 404);
  assert.equal((await corpo(m)).error?.code, -32601);
});

test("moderno: server/discover lista versões, capacidades e serverInfo", async () => {
  const r = await tratarMcp(moderno("server/discover"));
  assert.equal(r.status, 200);
  const { result } = await corpo(r);
  assert.equal(result?.resultType, "complete");
  assert.ok((result?.supportedVersions as string[]).includes("2026-07-28"));
  assert.ok((result?.supportedVersions as string[]).includes("2025-11-25"));
  assert.deepEqual(result?.capabilities, { tools: {} });
  assert.equal((result?._meta as Record<string, { name: string }>)["io.modelcontextprotocol/serverInfo"].name, "calcula-reforma");
});

test("moderno: tools/list traz cache e tools/call funciona", async () => {
  const lista = await corpo(await tratarMcp(moderno("tools/list")));
  assert.equal(lista.result?.cacheScope, "public");
  assert.equal(typeof lista.result?.ttlMs, "number");
  const chamada = await corpo(await tratarMcp(moderno("tools/call", { name: "consultar_aliquotas", arguments: {} })));
  assert.equal(chamada.result?.isError, false);
  assert.equal(chamada.result?.resultType, "complete");
});

test("moderno: versão não suportada e cabeçalhos que não batem", async () => {
  const versao = await tratarMcp(pedido(
    { jsonrpc: "2.0", id: 1, method: "tools/list", params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2030-01-01" } } },
    { "mcp-protocol-version": "2030-01-01", "mcp-method": "tools/list" },
  ));
  assert.equal(versao.status, 400);
  const v = await corpo(versao);
  assert.equal(v.error?.code, -32022);
  assert.ok((v.error?.data?.supported as string[]).includes("2026-07-28"));

  const semMetodo = await tratarMcp(moderno("tools/list", {}, { "mcp-method": "tools/call" }));
  assert.equal(semMetodo.status, 400);
  assert.equal((await corpo(semMetodo)).error?.code, -32020);

  const nomeErrado = await tratarMcp(moderno("tools/call", { name: "consultar_aliquotas", arguments: {} }, { "mcp-name": "outra" }));
  assert.equal((await corpo(nomeErrado)).error?.code, -32020);

  const nomeBase64 = await tratarMcp(moderno("tools/call", { name: "consultar_aliquotas", arguments: {} }, { "mcp-name": `=?base64?${btoa("consultar_aliquotas")}?=` }));
  assert.equal(nomeBase64.status, 200);
});

test("JSON quebrado, lote e corpo grande demais", async () => {
  assert.equal((await corpo(await tratarMcp(pedido("{quebrado")))).error?.code, -32700);
  assert.equal((await tratarMcp(pedido([{ jsonrpc: "2.0", id: 1, method: "tools/list" }]))).status, 400);
  const grande = await tratarMcp(pedido({ jsonrpc: "2.0", id: 1, method: "tools/list", params: { lixo: "x".repeat(40_000) } }));
  assert.equal(grande.status, 413);
});

test("origem: aceita HTTPS e localhost, recusa o resto", async () => {
  assert.equal(origemAceita(null), true);
  assert.equal(origemAceita("https://claude.ai"), true);
  assert.equal(origemAceita("http://localhost:6274"), true);
  assert.equal(origemAceita("http://malicioso.example"), false);
  assert.equal(origemAceita("lixo"), false);
  const r = await tratarMcp(pedido({ jsonrpc: "2.0", id: 1, method: "tools/list" }, { origin: "http://malicioso.example" }));
  assert.equal(r.status, 403);
});

test("limite por IP devolve 429 com Retry-After", async () => {
  for (let i = 0; i < LIMITE_POR_MINUTO; i++) await tratarMcp(pedido({ jsonrpc: "2.0", id: i, method: "tools/list" }));
  const r = await tratarMcp(pedido({ jsonrpc: "2.0", id: 999, method: "tools/list" }));
  assert.equal(r.status, 429);
  assert.equal(r.headers.get("retry-after"), "60");
});

test("GET e DELETE: 405", () => {
  assert.equal(metodoNaoPermitido().status, 405);
});

test("T67: servidor com configuração própria (conector com login): ferramentas, anotações, cache privado e auditoria", async () => {
  const chamadas: string[] = [];
  const config = {
    ferramentas: [
      { nome: "ler", titulo: "Ler", descricao: "lê", esquema: { type: "object" }, executar: () => ({ ok: true }) },
      { nome: "guardar", titulo: "Guardar", descricao: "guarda", esquema: { type: "object" }, somenteLeitura: false, executar: () => ({ ok: false, erro: { codigo: "X", mensagem: "x" } }) },
    ],
    instrucoes: "privado",
    info: { name: "conta", title: "Conta", version: "1", websiteUrl: "https://x" },
    limite: { chave: "conta:u1", porMinuto: 2 },
    tamanhoMaximo: 3_000_000,
    cache: "private" as const,
    aoChamar: (nome: string, ok: boolean) => chamadas.push(`${nome}:${ok}`),
  };
  const lista = await corpo(await tratarMcp(moderno("tools/list"), config));
  const tools = lista.result?.tools as { name: string; annotations: { readOnlyHint: boolean } }[];
  assert.deepEqual(tools.map((t) => [t.name, t.annotations.readOnlyHint]), [["ler", true], ["guardar", false]]);
  assert.equal(lista.result?.cacheScope, "private");
  const r = await corpo(await tratarMcp(moderno("tools/call", { name: "guardar", arguments: {} }), config));
  assert.equal(r.result?.isError, true);
  assert.deepEqual(chamadas, ["guardar:false"]);
  const limite = await tratarMcp(moderno("tools/list"), config);
  assert.equal(limite.status, 429, "limite por conta");
});
