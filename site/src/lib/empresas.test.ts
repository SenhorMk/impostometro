import { test } from "node:test";
import assert from "node:assert/strict";
import {
  avisoEmitenteDiferente, cnpjLegivel, empresaDasNotas, escolherAtiva, filtrarPorEmpresa, ordenarEmpresas, rotuloEmpresa,
  sugerirApelido, trechoDeArquivo, validarApelido, LIMITE_APELIDO,
} from "./empresas.ts";

const emp = (id: string, apelido: string, cnpj: string | null = null, criado_em = "2026-12-01T00:00:00Z") => ({ id, apelido, cnpj, criado_em });

test("apelido: obrigatório, espaços limpos, até 60 letras", () => {
  assert.deepEqual(validarApelido("  Padaria   do João "), { apelido: "Padaria do João" });
  assert.ok("erro" in validarApelido("   "));
  assert.ok("erro" in validarApelido("x".repeat(LIMITE_APELIDO + 1)));
  assert.deepEqual(validarApelido("x".repeat(LIMITE_APELIDO)), { apelido: "x".repeat(LIMITE_APELIDO) });
  assert.equal(sugerirApelido("  Padaria  do João Ltda "), "Padaria do João Ltda");
});

test("rótulo mostra o CNPJ legível quando existe", () => {
  assert.equal(cnpjLegivel("11222333000181"), "11.222.333/0001-81");
  assert.equal(rotuloEmpresa({ apelido: "Padaria", cnpj: "11222333000181" }), "Padaria · 11.222.333/0001-81");
  assert.equal(rotuloEmpresa({ apelido: "Padaria", cnpj: null }), "Padaria");
});

test("ordem por apelido sem acento nem maiúscula", () => {
  const l = ordenarEmpresas([emp("1", "padaria"), emp("2", "Árvore"), emp("3", "Mercado")]);
  assert.deepEqual(l.map((e) => e.id), ["2", "3", "1"]);
});

test("empresa ativa: a guardada se ainda existir, senão a primeira; nunca uma de fora da lista", () => {
  const l = [emp("a", "A"), emp("b", "B")];
  assert.equal(escolherAtiva(l, "b"), "b");
  assert.equal(escolherAtiva(l, "id-de-outra-conta"), "a");
  assert.equal(escolherAtiva(l, null), "a");
  assert.equal(escolherAtiva([], "b"), null);
});

test("notas vão para a empresa do CNPJ emitente; senão para a ativa", () => {
  const l = [emp("a", "A", "11222333000181"), emp("b", "B", "11444777000161")];
  assert.equal(empresaDasNotas(l, "11444777000161", "a"), "b");
  assert.equal(empresaDasNotas(l, "11.444.777/0001-61", "a"), "b");
  assert.equal(empresaDasNotas(l, "99999999000191", "a"), "a");
  assert.equal(empresaDasNotas(l, "12345678909", "a"), "a"); // CPF (produtor rural): fica a ativa
  assert.equal(empresaDasNotas(l, null, null), null);
});

test("aviso quando o CNPJ das notas não é o da empresa escolhida", () => {
  assert.match(avisoEmitenteDiferente({ apelido: "A", cnpj: "11222333000181" }, "11444777000161") ?? "", /11\.444\.777\/0001-61.*\(A\)/);
  assert.equal(avisoEmitenteDiferente({ apelido: "A", cnpj: "11222333000181" }, "11222333000181"), null);
  assert.equal(avisoEmitenteDiferente({ apelido: "A", cnpj: null }, "11444777000161"), null);
  assert.equal(avisoEmitenteDiferente(null, "11444777000161"), null);
});

test("filtro do histórico por empresa", () => {
  const itens = [{ empresa_id: "a" }, { empresa_id: "b" }, { empresa_id: null }, {}];
  assert.equal(filtrarPorEmpresa(itens, "todas").length, 4);
  assert.equal(filtrarPorEmpresa(itens, "a").length, 1);
  assert.equal(filtrarPorEmpresa(itens, "sem-empresa").length, 2);
  assert.equal(filtrarPorEmpresa(itens, "zzz").length, 0);
});

test("nome de arquivo sem acento nem símbolo", () => {
  assert.equal(trechoDeArquivo("Padaria do João / Filial 2"), "padaria-do-joao-filial-2");
  assert.equal(trechoDeArquivo("***"), "empresa");
});
