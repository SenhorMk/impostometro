/**
 * Testes da lista de espera (T49). Sem rede e sem banco: Siteverify e Supabase são simulados.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  chaveDeLimite,
  conferirTokenConfirmacao,
  linkConfirmacao,
  processarConfirmacao,
  tokenConfirmacao,
  VALIDADE_CONFIRMACAO_HORAS,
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

/** Banco simulado com a mesma regra do SQL 20261205120000: limite por chave, e-mail único, pendente x confirmada. */
function bancoSimulado() {
  const linhas = new Map<string, { id: string; confirmada: boolean }>();
  const limites = new Map<string, number>();
  const chamadas: Record<string, unknown>[] = [];
  const falhas: string[] = [];
  let n = 0;
  return {
    linhas,
    chamadas,
    falhas,
    inscrever: async (args: { p_email: string; p_chave: string; p_maximo: number }) => {
      chamadas.push(args);
      const total = (limites.get(args.p_chave) ?? 0) + 1;
      limites.set(args.p_chave, total);
      if (total > args.p_maximo) return { data: { resultado: "limite" }, error: null };
      const atual = linhas.get(args.p_email);
      if (atual?.confirmada) return { data: { resultado: "nada" }, error: null };
      const id = atual?.id ?? `3f2c7a9e-1b4d-4c8e-9a0f-${String(++n).padStart(12, "0")}`;
      linhas.set(args.p_email, { id, confirmada: false });
      return { data: { resultado: "enviar", id }, error: null };
    },
    envioFalhou: async (args: { p_id: string }) => {
      falhas.push(args.p_id);
      return { data: null, error: null };
    },
  };
}

type Enviado = { email: string; id: string; linkConfirmar: string; linkSair: string };
const SITE = new URL("https://calculareforma.mkautobots.site");

function deps(extra: Partial<DependenciasInscricao> = {}, enviados: Enviado[] = []): DependenciasInscricao {
  const banco = bancoSimulado();
  return {
    segredoCaptcha: "seg",
    segredo: SEGREDO,
    chaveEmail: "re_teste",
    inscrever: banco.inscrever,
    envioFalhou: banco.envioFalhou,
    enviarConfirmacao: async (dados) => {
      enviados.push(dados);
      return true;
    },
    conferir: async () => "ok",
    site: SITE,
    ip: "1.2.3.4",
    ...extra,
  };
}
const PEDIDO = { email: " Fulano@Exemplo.com", aceite: true, versao: VERSAO_ACEITE_LISTA, captcha: "tok" };

test("inscrição: resposta igual e imediata; e-mail de confirmação só sai DEPOIS (after) e para pendente", async () => {
  const banco = bancoSimulado();
  const enviados: Enviado[] = [];
  const d = deps({ inscrever: banco.inscrever, envioFalhou: banco.envioFalhou }, enviados);
  const a = await processarInscricao(PEDIDO, d);
  assert.equal(enviados.length, 0, "nada é enviado antes da resposta");
  assert.deepEqual([a.status, a.ok, a.mensagem], [200, true, MENSAGENS_LISTA.sucesso]);
  await a.depois!();
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].email, "fulano@exemplo.com");
  assert.match(enviados[0].linkConfirmar, /^https:\/\/calculareforma\.mkautobots\.site\/lista-espera\/confirmar#t=/);
  assert.match(enviados[0].linkSair, /\/lista-espera\/sair#t=/);
  // Já confirmada: mesma resposta, nenhum e-mail.
  banco.linhas.get("fulano@exemplo.com")!.confirmada = true;
  const b = await processarInscricao({ ...PEDIDO, email: "fulano@exemplo.com" }, { ...d, ip: "5.6.7.8" });
  assert.deepEqual([b.status, b.ok, b.mensagem], [a.status, a.ok, a.mensagem]);
  assert.equal(b.depois, undefined);
  assert.equal(banco.chamadas[0].p_versao, VERSAO_ACEITE_LISTA);
  assert.equal(banco.chamadas[0].p_maximo, LIMITE_POR_HORA);
  assert.ok(!JSON.stringify(banco.chamadas).includes("1.2.3.4"), "o IP não vai ao banco");
});

test("inscrição: e-mail que não saiu libera reenvio; exceção no envio também", async () => {
  const banco = bancoSimulado();
  const r = await processarInscricao(PEDIDO, deps({ inscrever: banco.inscrever, envioFalhou: banco.envioFalhou, enviarConfirmacao: async () => false }));
  await r.depois!();
  assert.equal(banco.falhas.length, 1);
  const r2 = await processarInscricao({ ...PEDIDO, email: "outro@exemplo.com" }, deps({ inscrever: banco.inscrever, envioFalhou: banco.envioFalhou, enviarConfirmacao: async () => { throw new Error("rede"); } }));
  await r2.depois!();
  assert.equal(banco.falhas.length, 2);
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

test("inscrição: teto diário de e-mails responde 503 com mensagem própria e não envia", async () => {
  const r = await processarInscricao(PEDIDO, deps({ inscrever: async () => ({ data: { resultado: "limite_envio" }, error: null }) }));
  assert.deepEqual([r.status, r.mensagem, r.depois], [503, MENSAGENS_LISTA.limiteEnvio, undefined]);
});

test("inscrição: sem configuração, CAPTCHA recusado ou banco fora não grava", async () => {
  let gravou = false;
  const inscrever = async () => {
    gravou = true;
    return { data: { resultado: "enviar", id: ID }, error: null };
  };
  assert.equal((await processarInscricao(PEDIDO, deps({ segredoCaptcha: undefined, inscrever }))).status, 503);
  assert.equal((await processarInscricao(PEDIDO, deps({ segredo: "curto", inscrever }))).status, 503);
  assert.equal((await processarInscricao(PEDIDO, deps({ chaveEmail: undefined, inscrever }))).status, 503, "sem RESEND_API_KEY");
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
  assert.equal((await processarInscricao(PEDIDO, deps({ inscrever: async () => ({ data: "nova", error: null }) }))).status, 503, "formato antigo do SQL");
  assert.equal((await processarInscricao(PEDIDO, deps({ inscrever: async () => ({ data: { resultado: "enviar", id: "x" }, error: null }) }))).status, 503);
});

test("token de confirmação: vale 48 horas, recusa adulterado, de outro segredo ou de saída", () => {
  const agora = new Date("2026-12-05T12:00:00Z");
  const token = tokenConfirmacao(SEGREDO, ID, agora);
  assert.deepEqual(conferirTokenConfirmacao(SEGREDO, token, agora), { ok: true, id: ID });
  const quaseVencendo = new Date(agora.getTime() + VALIDADE_CONFIRMACAO_HORAS * 3600_000 - 1000);
  assert.deepEqual(conferirTokenConfirmacao(SEGREDO, token, quaseVencendo), { ok: true, id: ID });
  const vencido = new Date(agora.getTime() + VALIDADE_CONFIRMACAO_HORAS * 3600_000);
  assert.deepEqual(conferirTokenConfirmacao(SEGREDO, token, vencido), { ok: false, motivo: "vencido" });
  const [id, expira, assinatura] = token.split(".");
  assert.equal(conferirTokenConfirmacao(SEGREDO, `${id}.${Number(expira) + 86400}.${assinatura}`, agora).ok, false, "mudar a validade invalida");
  assert.equal(conferirTokenConfirmacao("o".repeat(32), token, agora).ok, false);
  assert.equal(conferirTokenConfirmacao(SEGREDO, tokenDesinscricao(SEGREDO, ID), agora).ok, false, "token de saída não confirma");
  assert.equal(conferirTokenDesinscricao(SEGREDO, token), null, "token de confirmação não tira da lista");
  for (const ruim of [undefined, 42, "", "a.b.c", `${ID}.1.${"0".repeat(64)}`, "x".repeat(200)]) {
    assert.equal(conferirTokenConfirmacao(SEGREDO, ruim, agora).ok, false, String(ruim));
  }
  assert.deepEqual(conferirTokenConfirmacao(["o".repeat(32), SEGREDO], token, agora), { ok: true, id: ID }, "rotação: segredo anterior ainda confere");
  const link = linkConfirmacao(SEGREDO, ID, SITE, agora);
  assert.equal(link, `https://calculareforma.mkautobots.site/lista-espera/confirmar#t=${token}`);
});

test("confirmação: só com token autêntico e no prazo; segunda vez diz que já estava", async () => {
  const estado = new Map([[ID, "pendente"]]);
  const confirmar = async ({ p_id }: { p_id: string }) => {
    const e = estado.get(p_id);
    if (!e) return { data: "nao_encontrada", error: null };
    if (e === "confirmada") return { data: "ja_confirmada", error: null };
    estado.set(p_id, "confirmada");
    return { data: "confirmada", error: null };
  };
  const agora = new Date("2026-12-05T12:00:00Z");
  const token = tokenConfirmacao(SEGREDO, ID, agora);
  const d = { segredo: SEGREDO, confirmar, agora };
  assert.equal((await processarConfirmacao({ token: "falso" }, d)).status, 400);
  assert.equal(estado.get(ID), "pendente");
  assert.deepEqual(await processarConfirmacao({ token }, d), { status: 200, ok: true, mensagem: MENSAGENS_LISTA.confirmada });
  assert.deepEqual(await processarConfirmacao({ token }, d), { status: 200, ok: true, mensagem: MENSAGENS_LISTA.jaConfirmada });
  const depois = new Date(agora.getTime() + 49 * 3600_000);
  assert.deepEqual((await processarConfirmacao({ token }, { ...d, agora: depois })).status, 410);
  estado.delete(ID);
  assert.equal((await processarConfirmacao({ token }, d)).status, 404, "saiu da lista: link não ressuscita");
  assert.equal((await processarConfirmacao({ token }, { ...d, segredo: undefined })).status, 503);
  assert.equal((await processarConfirmacao({ token }, { ...d, confirmar: null })).status, 503);
  assert.equal((await processarConfirmacao({ token }, { ...d, confirmar: async () => ({ data: null, error: { code: "X" } }) })).status, 503);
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
  const confirmacao = readFileSync(new URL("../../../supabase/migrations/20261205120000_lista_espera_confirmacao.sql", import.meta.url), "utf8");
  assert.match(confirmacao, new RegExp(`p_maximo integer default ${LIMITE_POR_HORA}`));
  assert.match(confirmacao, /interval '6 months'/);
  assert.match(confirmacao, new RegExp(`interval '${VALIDADE_CONFIRMACAO_HORAS / 24} days'`), "pendente vence junto com o link");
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
  for (const arquivo of ["../app/api/lista-espera/route.ts", "../app/api/lista-espera/sair/route.ts", "../app/api/lista-espera/confirmar/route.ts", "./lista-espera.ts", "./email-lista-espera.ts", "../components/ConfirmarLista.tsx", "../components/ListaEspera.tsx", "../components/SairDaLista.tsx"]) {
    const codigo = readFileSync(new URL(arquivo, import.meta.url), "utf8");
    for (const linha of codigo.split("\n").filter((l) => /console\.(log|warn|error|info)/.test(l))) {
      assert.ok(!/email|token|corpo|captcha|args/.test(linha.replace(/\[lista-espera\][^`"]*/, "")), `${arquivo}: ${linha.trim()}`);
    }
  }
});
