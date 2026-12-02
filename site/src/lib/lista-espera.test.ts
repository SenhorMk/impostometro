/**
 * Testes da lista de espera (T49). Sem rede e sem banco: Siteverify e Supabase são simulados.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  chaveDeLimite,
  conferirCaptcha,
  conferirTokenDesinscricao,
  ipDoVisitante,
  ipParaLimite,
  LIMITE_POR_HORA,
  linkDesinscricao,
  MENSAGENS_LISTA,
  normalizarEmail,
  processarInscricao,
  processarSaida,
  processarSaidaPorEmail,
  segredosDeConferencia,
  tokenDesinscricao,
  validarPedido,
  VERSAO_ACEITE_LISTA,
  type DependenciasInscricao,
} from "./lista-espera.ts";

const SEGREDO = "s".repeat(32);
const ID = "3f2c7a9e-1b4d-4c8e-9a0f-123456789abc";

test("normaliza e valida o e-mail", () => {
  assert.equal(normalizarEmail("  Fulano@Exemplo.COM "), "fulano@exemplo.com");
  for (const ruim of ["", "a@b", "sem-arroba.com", "a b@c.com", "a@@c.com", "a@.c.com", "a@c..com", "x".repeat(65) + "@c.com", `a@${"c".repeat(250)}.com`, 42, null]) {
    assert.equal(normalizarEmail(ruim), null, String(ruim));
  }
});

test("pedido: aceite tem de ser true, versão a atual, CAPTCHA presente", () => {
  const base = { email: "a@exemplo.com", aceite: true, versao: VERSAO_ACEITE_LISTA, captcha: "tok" };
  assert.deepEqual(validarPedido(base), { ok: true, pedido: { email: "a@exemplo.com", origem: "site", token: "tok" } });
  assert.equal((validarPedido({ ...base, origem: "planos" }) as { pedido: { origem: string } }).pedido.origem, "planos");
  assert.equal((validarPedido({ ...base, origem: "hack" }) as { pedido: { origem: string } }).pedido.origem, "site");
  assert.deepEqual(validarPedido({ ...base, aceite: "true" }), { ok: false, erro: "aceite" });
  assert.deepEqual(validarPedido({ ...base, aceite: undefined }), { ok: false, erro: "aceite" });
  assert.deepEqual(validarPedido({ ...base, versao: "2020-01-01" }), { ok: false, erro: "versao" });
  assert.deepEqual(validarPedido({ ...base, captcha: "" }), { ok: false, erro: "captcha" });
  assert.deepEqual(validarPedido({ ...base, captcha: "x".repeat(2049) }), { ok: false, erro: "captcha" });
  assert.deepEqual(validarPedido({ ...base, email: "ruim" }), { ok: false, erro: "email" });
  assert.deepEqual(validarPedido([]), { ok: false, erro: "corpo" });
});

test("chave do limite: HMAC, sem o IP, muda por dia e por IP", () => {
  const dia1 = new Date("2026-12-02T10:00:00Z");
  const k = chaveDeLimite(SEGREDO, "189.40.12.7", dia1);
  assert.match(k, /^[0-9a-f]{64}$/); // formato que o banco aceita
  assert.ok(!k.includes("189"));
  assert.equal(chaveDeLimite(SEGREDO, "189.40.12.7", new Date("2026-12-02T23:59:59Z")), k);
  assert.notEqual(chaveDeLimite(SEGREDO, "189.40.12.7", new Date("2026-12-03T00:00:00Z")), k);
  assert.notEqual(chaveDeLimite(SEGREDO, "189.40.12.8", dia1), k);
  assert.notEqual(chaveDeLimite("t".repeat(32), "189.40.12.7", dia1), k);
});

test("token de saída: aceita o autêntico, recusa adulterado ou de outro segredo", () => {
  const t = tokenDesinscricao(SEGREDO, ID);
  assert.equal(conferirTokenDesinscricao(SEGREDO, t), ID);
  assert.equal(conferirTokenDesinscricao("t".repeat(32), t), null);
  assert.equal(conferirTokenDesinscricao(SEGREDO, t.slice(0, -1) + (t.endsWith("0") ? "1" : "0")), null);
  assert.equal(conferirTokenDesinscricao(SEGREDO, ID.replace("3f", "4f") + t.slice(36)), null);
  for (const ruim of ["", ID, `${ID}.`, `${t}.extra`, "x".repeat(200), 1, null]) assert.equal(conferirTokenDesinscricao(SEGREDO, ruim), null);
  const link = new URL(linkDesinscricao(SEGREDO, ID, new URL("https://calculareforma.mkautobots.site")));
  assert.equal(link.pathname, "/lista-espera/sair");
  assert.equal(link.search, "", "token nunca na query string (vai para logs do servidor)");
  assert.equal(conferirTokenDesinscricao(SEGREDO, new URLSearchParams(link.hash.slice(1)).get("t")), ID);
});

test("rotação do segredo: link antigo continua valendo enquanto o anterior estiver configurado", () => {
  const NOVO = "n".repeat(40);
  const antigo = tokenDesinscricao(SEGREDO, ID);
  assert.equal(conferirTokenDesinscricao(segredosDeConferencia(NOVO, SEGREDO), antigo), ID);
  assert.equal(conferirTokenDesinscricao(segredosDeConferencia(NOVO, SEGREDO), tokenDesinscricao(NOVO, ID)), ID);
  assert.equal(conferirTokenDesinscricao(segredosDeConferencia(NOVO, undefined), antigo), null, "sem o anterior, o link antigo cai");
  assert.deepEqual(segredosDeConferencia(NOVO, "curto"), [NOVO], "anterior fraco é ignorado");
  assert.deepEqual(segredosDeConferencia(undefined, SEGREDO), [SEGREDO]);
});

test("IP do limite: IPv6 conta pelo /64 e só se confia nos cabeçalhos na Vercel", () => {
  assert.equal(ipParaLimite("189.40.12.7"), "189.40.12.7");
  assert.equal(ipParaLimite("2804:14c:1:2:aaaa:bbbb:cccc:dddd"), ipParaLimite("2804:14c:1:2::5"));
  assert.notEqual(ipParaLimite("2804:14c:1:2::5"), ipParaLimite("2804:14c:1:3::5"));
  assert.equal(ipParaLimite("::ffff:10.0.0.1"), "10.0.0.1");
  assert.equal(ipParaLimite("[2001:DB8::1]"), "2001:db8:0:0::/64");
  const dia = new Date("2026-12-02T10:00:00Z");
  assert.equal(chaveDeLimite(SEGREDO, "2804:14c:1:2::1", dia), chaveDeLimite(SEGREDO, "2804:14c:1:2:ffff::9", dia));
  const pedido = new Request("https://x/", { headers: { "x-real-ip": "1.2.3.4", "x-forwarded-for": "5.6.7.8" } });
  assert.equal(ipDoVisitante(pedido, true), "1.2.3.4");
  assert.equal(ipDoVisitante(pedido, false), "local", "fora da Vercel o cabeçalho é do visitante");
});

function siteverify(resposta: unknown, status = 200): typeof fetch {
  return (async () => new Response(JSON.stringify(resposta), { status })) as unknown as typeof fetch;
}

test("Siteverify: só 'ok' com sucesso e hostname esperado", async () => {
  const h = ["calculareforma.mkautobots.site"];
  assert.equal(await conferirCaptcha("seg", "tok", { hostnames: h, fetch: siteverify({ success: true, hostname: h[0] }) }), "ok");
  assert.equal(await conferirCaptcha("seg", "tok", { hostnames: h, fetch: siteverify({ success: true, hostname: "outro.site" }) }), "recusado");
  assert.equal(await conferirCaptcha("seg", "tok", { hostnames: h, fetch: siteverify({ success: true }) }), "recusado");
  assert.equal(await conferirCaptcha("seg", "tok", { hostnames: [], fetch: siteverify({ success: true, hostname: "localhost" }) }), "ok");
  for (const codigo of ["timeout-or-duplicate", "invalid-input-response"]) {
    assert.equal(await conferirCaptcha("seg", "tok", { hostnames: h, fetch: siteverify({ success: false, "error-codes": [codigo] }) }), "recusado", codigo);
  }
  assert.equal(await conferirCaptcha("seg", "tok", { hostnames: h, fetch: siteverify({ success: false, "error-codes": ["invalid-input-secret"] }) }), "indisponivel");
  assert.equal(await conferirCaptcha("seg", "tok", { hostnames: h, fetch: siteverify({}, 500) }), "indisponivel");
  assert.equal(await conferirCaptcha("seg", "tok", { hostnames: h, fetch: (async () => { throw new Error("rede"); }) as unknown as typeof fetch }), "indisponivel");
});

test("Siteverify recebe o segredo, o token e o IP (nunca o e-mail)", async () => {
  let corpo = "";
  const f = (async (_url: string, init: RequestInit) => {
    corpo = String(init.body);
    return new Response(JSON.stringify({ success: true, hostname: "h" }));
  }) as unknown as typeof fetch;
  await conferirCaptcha("seg", "tok", { ip: "1.2.3.4", hostnames: ["h"], fetch: f });
  assert.deepEqual(Object.fromEntries(new URLSearchParams(corpo)), { secret: "seg", response: "tok", remoteip: "1.2.3.4" });
});

/** Banco simulado com a mesma regra do SQL: limite por chave e e-mail único. */
function bancoSimulado() {
  const emails = new Set<string>();
  const limites = new Map<string, number>();
  const chamadas: Record<string, unknown>[] = [];
  return {
    emails,
    chamadas,
    inscrever: async (args: { p_email: string; p_chave: string; p_maximo: number }) => {
      chamadas.push(args);
      const total = (limites.get(args.p_chave) ?? 0) + 1;
      limites.set(args.p_chave, total);
      if (total > args.p_maximo) return { data: "limite", error: null };
      if (emails.has(args.p_email)) return { data: "existente", error: null };
      emails.add(args.p_email);
      return { data: "nova", error: null };
    },
  };
}

function deps(extra: Partial<DependenciasInscricao> = {}): DependenciasInscricao {
  return { segredoCaptcha: "seg", segredo: SEGREDO, inscrever: bancoSimulado().inscrever, conferir: async () => "ok", ip: "1.2.3.4", ...extra };
}
const PEDIDO = { email: " Fulano@Exemplo.com", aceite: true, versao: VERSAO_ACEITE_LISTA, captcha: "tok" };

test("inscrição: e-mail novo e repetido têm a MESMA resposta; grava normalizado", async () => {
  const banco = bancoSimulado();
  const a = await processarInscricao(PEDIDO, deps({ inscrever: banco.inscrever }));
  const b = await processarInscricao({ ...PEDIDO, email: "fulano@exemplo.com" }, deps({ inscrever: banco.inscrever, ip: "5.6.7.8" }));
  assert.deepEqual(a, { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sucesso });
  assert.deepEqual(b, a);
  assert.deepEqual([...banco.emails], ["fulano@exemplo.com"]);
  assert.equal(banco.chamadas[0].p_versao, VERSAO_ACEITE_LISTA);
  assert.equal(banco.chamadas[0].p_maximo, LIMITE_POR_HORA);
  assert.ok(!JSON.stringify(banco.chamadas).includes("1.2.3.4"), "o IP não vai ao banco");
});

test("inscrição: limite compartilhado responde 429 a partir da 6ª tentativa do mesmo IP no dia", async () => {
  const banco = bancoSimulado();
  const respostas = [];
  for (let i = 0; i < LIMITE_POR_HORA + 1; i++) {
    respostas.push(await processarInscricao({ ...PEDIDO, email: `p${i}@exemplo.com` }, deps({ inscrever: banco.inscrever })));
  }
  assert.deepEqual(respostas.map((r) => r.status), [200, 200, 200, 200, 200, 429]);
  assert.equal(respostas.at(-1)!.bloqueio, "limite_lista_espera");
});

test("inscrição: sem configuração, CAPTCHA recusado ou banco fora não grava", async () => {
  let gravou = false;
  const inscrever = async () => {
    gravou = true;
    return { data: "nova", error: null };
  };
  assert.equal((await processarInscricao(PEDIDO, deps({ segredoCaptcha: undefined, inscrever }))).status, 503);
  assert.equal((await processarInscricao(PEDIDO, deps({ segredo: "curto", inscrever }))).status, 503);
  assert.equal((await processarInscricao(PEDIDO, deps({ inscrever: null }))).status, 503);
  const recusado = await processarInscricao(PEDIDO, deps({ conferir: async () => "recusado", inscrever }));
  assert.deepEqual([recusado.status, recusado.mensagem, recusado.bloqueio], [400, MENSAGENS_LISTA.captcha, "captcha_recusado"]);
  assert.equal((await processarInscricao(PEDIDO, deps({ conferir: async () => "indisponivel", inscrever }))).status, 503);
  const semAceite = await processarInscricao({ ...PEDIDO, aceite: false }, deps({ inscrever }));
  assert.deepEqual([semAceite.status, semAceite.campo], [400, "aceite"]);
  assert.equal((await processarInscricao({ ...PEDIDO, email: "x@" }, deps({ inscrever }))).campo, "email");
  assert.equal(gravou, false);
  const fora = await processarInscricao(PEDIDO, deps({ inscrever: async () => ({ data: null, error: { code: "PGRST" } }) }));
  assert.equal(fora.status, 503);
  assert.ok(!JSON.stringify(fora).includes("fulano"), "o e-mail não aparece em aviso de log");
  assert.equal((await processarInscricao(PEDIDO, deps({ inscrever: async () => ({ data: "???", error: null }) }))).status, 503);
});

test("saída: só com token autêntico; segunda vez diz que já saiu", async () => {
  const lista = new Set([ID]);
  const sair = async ({ p_id }: { p_id: string }) => ({ data: lista.delete(p_id), error: null });
  const token = tokenDesinscricao(SEGREDO, ID);
  assert.equal((await processarSaida({ token: "falso" }, { segredo: SEGREDO, sair })).status, 400);
  assert.equal(lista.size, 1);
  assert.deepEqual(await processarSaida({ token }, { segredo: SEGREDO, sair }), { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sairOk });
  assert.equal((await processarSaida({ token }, { segredo: SEGREDO, sair })).status, 404);
  assert.equal((await processarSaida({ token }, { segredo: undefined, sair })).status, 503);
});

test("formulário e servidor usam a mesma versão do aceite e o SQL usa o mesmo limite", () => {
  const formulario = readFileSync(new URL("../components/ListaEspera.tsx", import.meta.url), "utf8");
  assert.match(formulario, new RegExp(`VERSAO_ACEITE_FORMULARIO = "${VERSAO_ACEITE_LISTA}"`));
  const sql = readFileSync(new URL("../../../supabase/migrations/20261202120000_lista_espera.sql", import.meta.url), "utf8");
  assert.match(sql, new RegExp(`p_maximo integer default ${LIMITE_POR_HORA}`));
  assert.match(sql, /interval '6 months'/);
});

test("saída pelo formulário (antes do aviso): CAPTCHA, limite e resposta neutra", async () => {
  const lista = new Set(["fulano@exemplo.com"]);
  const chamadas: Record<string, unknown>[] = [];
  const sairPorEmail = async (args: { p_email: string; p_chave: string; p_maximo: number }) => {
    chamadas.push(args);
    lista.delete(args.p_email);
    return { data: chamadas.length > LIMITE_POR_HORA ? "limite" : "ok", error: null };
  };
  const d = { segredoCaptcha: "seg", segredo: SEGREDO, sairPorEmail, conferir: async () => "ok" as const, ip: "1.2.3.4" };
  const naLista = await processarSaidaPorEmail({ email: " Fulano@Exemplo.com", captcha: "tok" }, d);
  const foraDaLista = await processarSaidaPorEmail({ email: "ninguem@exemplo.com", captcha: "tok" }, d);
  assert.deepEqual(naLista, { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sairPorEmail });
  assert.deepEqual(foraDaLista, naLista, "não revela quem estava na lista");
  assert.equal(lista.size, 0);
  assert.equal(chamadas[0].p_email, "fulano@exemplo.com");
  assert.ok(!JSON.stringify(chamadas).includes("1.2.3.4"));
  const recusado = await processarSaidaPorEmail({ email: "a@exemplo.com", captcha: "tok" }, { ...d, conferir: async () => "recusado" as const });
  assert.equal(recusado.status, 400);
  assert.equal(chamadas.length, 2, "CAPTCHA recusado não chega ao banco");
  assert.equal((await processarSaidaPorEmail({ email: "ruim", captcha: "tok" }, d)).campo, "email");
  assert.equal((await processarSaidaPorEmail({ email: "a@exemplo.com" }, d)).status, 400);
  assert.equal((await processarSaidaPorEmail({ email: "a@exemplo.com", captcha: "tok" }, { ...d, segredoCaptcha: undefined })).status, 503);
  for (let i = 0; i < 3; i++) await processarSaidaPorEmail({ email: `p${i}@exemplo.com`, captcha: "tok" }, d);
  assert.equal((await processarSaidaPorEmail({ email: "p9@exemplo.com", captcha: "tok" }, d)).status, 429);
});

test("rotas e componentes: nada de e-mail, token ou corpo em console.*", () => {
  for (const arquivo of ["../app/api/lista-espera/route.ts", "../app/api/lista-espera/sair/route.ts", "./lista-espera.ts", "../components/ListaEspera.tsx", "../components/SairDaLista.tsx"]) {
    const codigo = readFileSync(new URL(arquivo, import.meta.url), "utf8");
    for (const linha of codigo.split("\n").filter((l) => /console\.(log|warn|error|info)/.test(l))) {
      assert.ok(!/email|token|corpo|captcha|args/.test(linha.replace(/\[lista-espera\][^`"]*/, "")), `${arquivo}: ${linha.trim()}`);
    }
  }
});
