/**
 * Testes do e-mail de confirmação da lista de espera (T54). Sem rede: o Resend é simulado.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { enviarPeloResend, montarEmailConfirmacao, REMETENTE_PADRAO, URL_RESEND } from "./email-lista-espera.ts";

const DADOS = {
  linkConfirmar: "https://calculareforma.mkautobots.site/lista-espera/confirmar#t=abc.123.def",
  linkSair: "https://calculareforma.mkautobots.site/lista-espera/sair#t=abc.def",
  site: new URL("https://calculareforma.mkautobots.site"),
  validadeHoras: 48,
};

test("e-mail: tem botão, link de texto, saída, aviso de não-governo e a validade", () => {
  const { assunto, html, texto } = montarEmailConfirmacao(DADOS);
  assert.match(assunto, /Confirme seu e-mail/);
  assert.equal(html.split(DADOS.linkConfirmar).length - 1, 4, "botão (Outlook), botão (demais), link de texto (href e texto visível)");
  assert.ok(html.includes(DADOS.linkSair));
  assert.match(html, /não é da Receita Federal nem do governo/);
  assert.match(html, /48 horas/);
  assert.ok(html.includes("https://calculareforma.mkautobots.site/marca/calcula-reforma-mkautobots-email.png"), "logo em PNG absoluto (Gmail não mostra SVG)");
  assert.match(html, /<v:roundrect/, "botão em VML para o Outlook");
  assert.ok(!/<script/i.test(html));
  assert.ok(texto.includes(DADOS.linkConfirmar) && texto.includes(DADOS.linkSair), "versão em texto puro com os dois links");
});

test("e-mail: escapa caracteres de HTML nos links", () => {
  const { html } = montarEmailConfirmacao({ ...DADOS, linkConfirmar: 'https://x.test/"><img src=x>' });
  assert.ok(!html.includes('"><img src=x>'));
});

test("Resend: manda chave no cabeçalho, remetente padrão, texto e idempotência; falha vira false", async () => {
  const pedidos: { url: string; init: RequestInit }[] = [];
  const fetchSimulado = (async (url: string, init: RequestInit) => {
    pedidos.push({ url, init });
    return new Response(JSON.stringify({ id: "1" }), { status: 200 });
  }) as unknown as typeof fetch;
  const ok = await enviarPeloResend("re_x", { para: "a@exemplo.com", assunto: "A", html: "<p>h</p>", texto: "t", idempotencia: "k1" }, { fetch: fetchSimulado });
  assert.equal(ok, true);
  assert.equal(pedidos[0].url, URL_RESEND);
  const h = pedidos[0].init.headers as Record<string, string>;
  assert.equal(h.Authorization, "Bearer re_x");
  assert.equal(h["Idempotency-Key"], "k1");
  const corpo = JSON.parse(String(pedidos[0].init.body));
  assert.deepEqual([corpo.from, corpo.to, corpo.text], [REMETENTE_PADRAO, ["a@exemplo.com"], "t"]);
  const recusado = (async () => new Response("{}", { status: 422 })) as unknown as typeof fetch;
  assert.equal(await enviarPeloResend("re_x", { para: "a@exemplo.com", assunto: "A", html: "h", texto: "t", idempotencia: "k" }, { fetch: recusado }), false);
  const caiu = (async () => { throw new Error("rede"); }) as unknown as typeof fetch;
  assert.equal(await enviarPeloResend("re_x", { para: "a@exemplo.com", assunto: "A", html: "h", texto: "t", idempotencia: "k" }, { fetch: caiu }), false);
});
