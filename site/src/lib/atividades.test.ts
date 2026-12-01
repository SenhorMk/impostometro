/**
 * Registro de atividades (T48): textos da tela "Atividade da conta".
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { atividadeImportante, detalheAtividade, tituloAtividade } from "./atividades.ts";

const a = (tipo: string, detalhe: Record<string, unknown> = {}, ip: string | null = null, resultado = "ok") => ({ criado_em: "2026-12-01T12:00:00Z", tipo, detalhe, ip, resultado });

test("login mostra navegador, sistema, aparelho e a rede mascarada", () => {
  assert.equal(tituloAtividade(a("login")), "Entrada na conta");
  assert.equal(detalheAtividade(a("login", { navegador: "Chrome", sistema: "Android", aparelho: "celular" }, "189.40.12.0/24")), "Chrome no Android (celular) · rede 189.40.12.0/24");
});

test("empresa alterada mostra só os nomes dos campos, em português", () => {
  assert.equal(detalheAtividade(a("empresa_alterada", { campos: ["cnpj", "razao_social"] })), "mudou: CNPJ, razão social");
});

test("assinatura, importação e bloqueio em linguagem simples", () => {
  assert.equal(detalheAtividade(a("assinatura_mudou", { de: "pendente", para: "ativa", valido_ate: "2027-02-13" })), "de esperando pagamento para ativa · acesso até 13/02/2027");
  assert.equal(detalheAtividade(a("assinatura_mudou", { de: null, para: "pendente" })), "pedido criado (esperando pagamento)");
  assert.equal(detalheAtividade(a("importacao", { notas: 1, itens: 3 })), "1 nota · 3 itens");
  assert.equal(detalheAtividade(a("bloqueio", { motivo: "limite_de_pedidos" }, null, "negado")), "muitos pedidos seguidos");
});

test("tipo desconhecido aparece como está (nada fica escondido)", () => {
  assert.equal(tituloAtividade(a("algo_novo")), "algo_novo");
});

test("trocas de acesso e bloqueios ficam destacados", () => {
  assert.equal(atividadeImportante(a("senha_trocada")), true);
  assert.equal(atividadeImportante(a("bloqueio", {}, null, "negado")), true);
  assert.equal(atividadeImportante(a("calculo_salvo")), false);
});
