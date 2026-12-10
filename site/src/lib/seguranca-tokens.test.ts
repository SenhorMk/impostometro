/**
 * Revisão de segurança 3 (dez/2026): token de assistente de IA não entra nas rotas da pessoa, e a
 * tela de autorização avisa quando o endereço de volta não é de um assistente conhecido.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";

// Configuração falsa: o teste prova que o token de assistente é recusado ANTES de ir ao Supabase.
process.env.SUPABASE_URL = "http://127.0.0.1:9";
process.env.SUPABASE_SECRET_KEY = "chave-falsa-so-para-teste";
const { tokenDeAssistente, usuarioDoPedido } = await import("./supabase-servidor.ts");
const { destinoConhecido } = await import("./agentes-permissoes.ts");

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = (campos: Record<string, unknown>) => `${b64({ alg: "ES256" })}.${b64(campos)}.assinatura`;

test("tokenDeAssistente: reconhece o campo client_id do OAuth", () => {
  assert.equal(tokenDeAssistente(token({ sub: "u", client_id: "abc" })), true);
  assert.equal(tokenDeAssistente(token({ sub: "u" })), false);
  assert.equal(tokenDeAssistente(token({ sub: "u", client_id: null })), false);
  assert.equal(tokenDeAssistente("lixo"), false);
  assert.equal(tokenDeAssistente("a.%%%.c"), false);
});

test("usuarioDoPedido recusa token de assistente sem nem perguntar ao Supabase", async () => {
  const pedido = new Request("https://x/api/assinatura", { headers: { authorization: `Bearer ${token({ sub: "u", client_id: "abc" })}` } });
  // Se fosse ao Supabase, a porta 9 (fechada) daria erro ou demora; a resposta é null na hora.
  assert.equal(await usuarioDoPedido(pedido), null);
  const minusculo = new Request("https://x/api/conta/chaves", { headers: { authorization: `bearer   ${token({ sub: "u", client_id: "abc" })}` } });
  assert.equal(await usuarioDoPedido(minusculo), null);
});

test("tela de autorização: só Claude e ChatGPT contam como destino conhecido", () => {
  for (const h of ["claude.ai", "www.claude.ai", "claude.com", "chatgpt.com", "chat.openai.com", "CLAUDE.AI."]) assert.equal(destinoConhecido(h), true, h);
  for (const h of ["evilclaude.ai", "claude.ai.golpe.com", "claude-ai.com", "chatgpt.com.br", "localhost", ""]) assert.equal(destinoConhecido(h), false, h);
});
