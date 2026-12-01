import { test } from "node:test";
import assert from "node:assert/strict";
import { lerLinkDaUrl, limparCodigo } from "./link-acesso.ts";

test("link com token_hash funciona em qualquer aparelho", () => {
  assert.deepEqual(lerLinkDaUrl("?token_hash=pkce_abc123def456&type=email", ""), { tipo: "token_hash", tokenHash: "pkce_abc123def456", tipoOtp: "email" });
  assert.deepEqual(lerLinkDaUrl("?token_hash=abcdef123456&type=signup", ""), { tipo: "token_hash", tokenHash: "abcdef123456", tipoOtp: "signup" });
  // tipo desconhecido vira "email"; token com caractere estranho é ignorado
  assert.deepEqual(lerLinkDaUrl("?token_hash=abcdef123456&type=xyz", ""), { tipo: "token_hash", tokenHash: "abcdef123456", tipoOtp: "email" });
  assert.equal(lerLinkDaUrl("?token_hash=<script>", ""), null);
});

test("link antigo com ?code= e erros do Supabase", () => {
  assert.deepEqual(lerLinkDaUrl("?code=123", ""), { tipo: "codigo" });
  assert.deepEqual(lerLinkDaUrl("", "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"), { tipo: "erro", vencido: true });
  assert.deepEqual(lerLinkDaUrl("?error=server_error", ""), { tipo: "erro", vencido: false });
  assert.equal(lerLinkDaUrl("", ""), null);
});

test("código digitado: só números, 6 a 8 dígitos", () => {
  assert.equal(limparCodigo(" 123 456 "), "123456");
  assert.equal(limparCodigo("12345"), null);
  assert.equal(limparCodigo("123456789"), null);
  assert.equal(limparCodigo("12345678"), "12345678");
});

import { mensagemErroLogin, problemaDaSenha } from "./link-acesso.ts";

test("senha: 8+ caracteres, letras e números, nada óbvio", () => {
  assert.match(problemaDaSenha("abc123")!, /8 caracteres/);
  assert.match(problemaDaSenha("abcdefgh")!, /letras e números/);
  assert.match(problemaDaSenha("12345678")!, /letras e números/);
  assert.match(problemaDaSenha("Senha123")!, /comum/);
  assert.match(problemaDaSenha("mateus2026", "mateus@x.com")!, /e-mail/);
  assert.equal(problemaDaSenha("Cafe-com-pao7"), null);
  assert.match(problemaDaSenha("a1".repeat(40))!, /72/);
});

test("erro de login não revela se o e-mail existe", () => {
  const a = mensagemErroLogin({ status: 400, code: "invalid_credentials" });
  const b = mensagemErroLogin({ status: 400, code: "email_not_confirmed" });
  const c = mensagemErroLogin({ status: 400, code: "user_not_found" });
  assert.equal(a, b);
  assert.equal(b, c);
  assert.match(mensagemErroLogin({ status: 429 })!, /Muitas tentativas/);
  assert.equal(mensagemErroLogin(null), null);
  assert.match(a!, /ainda não tem senha/);
});
