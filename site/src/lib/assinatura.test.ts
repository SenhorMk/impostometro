import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarEvento, cobrancasParaTela, conferirPagamentos, hojeBrasil, precoCentavos, somarMes, temAcesso } from "./assinatura.ts";

test("somarMes não pula o fim do mês", () => {
  assert.equal(somarMes("2027-01-31"), "2027-02-28");
  assert.equal(somarMes("2027-12-15"), "2028-01-15");
  assert.equal(somarMes("2028-01-31"), "2028-02-29");
});

test("pagamento confirmado ativa até vencimento + 1 mês + 3 dias", () => {
  const a = aplicarEvento({ status: "pendente", valido_ate: null }, "PAYMENT_CONFIRMED", { dueDate: "2027-01-10" });
  assert.deepEqual(a, { status: "ativa", valido_ate: "2027-02-13" });
  assert.equal(temAcesso(a, "2027-02-13"), true);
  assert.equal(temAcesso(a, "2027-02-14"), false);
});

test("atraso muda o status, mas mantém o que já foi pago", () => {
  const a = aplicarEvento({ status: "ativa", valido_ate: "2027-02-13" }, "PAYMENT_OVERDUE");
  assert.deepEqual(a, { status: "atrasada", valido_ate: "2027-02-13" });
  assert.equal(temAcesso(a, "2027-02-11"), true);
});

test("cancelar vale até o fim do mês pago; estorno corta na hora", () => {
  const c = aplicarEvento({ status: "ativa", valido_ate: "2027-02-13" }, "SUBSCRIPTION_DELETED")!;
  assert.equal(c.status, "cancelada");
  assert.equal(temAcesso(c, "2027-02-01"), true);
  assert.equal(aplicarEvento(c, "PAYMENT_OVERDUE"), null);
  const e = aplicarEvento({ status: "ativa", valido_ate: "2027-02-13" }, "PAYMENT_REFUNDED");
  assert.equal(temAcesso(e, "2027-02-01"), false);
});

test("aviso repetido ou antigo não encurta o acesso", () => {
  const a = aplicarEvento({ status: "ativa", valido_ate: "2027-03-13" }, "PAYMENT_RECEIVED", { dueDate: "2027-01-10" });
  assert.equal(a!.valido_ate, "2027-03-13");
});

test("pendente não tem acesso; eventos desconhecidos não mudam nada", () => {
  assert.equal(temAcesso({ status: "pendente", valido_ate: "2099-01-01" }), false);
  assert.equal(aplicarEvento({ status: "ativa", valido_ate: null }, "PAYMENT_CHECKOUT_VIEWED"), null);
});

test("preço: R$ 29 por padrão; variável só aceita a partir de R$ 1", () => {
  assert.equal(precoCentavos({}), 2900);
  assert.equal(precoCentavos({ ASSINATURA_PRECO_CENTAVOS: "100" }), 100);
  assert.equal(precoCentavos({ ASSINATURA_PRECO_CENTAVOS: "5" }), 2900);
  assert.equal(hojeBrasil(new Date("2027-01-01T02:00:00Z")), "2026-12-31");
});

test("cobranças para a conta: em português, mais recente primeiro, link só se for seguro", () => {
  const seguro = (l: unknown) => (typeof l === "string" && l.startsWith("https://www.asaas.com/") ? l : null);
  const lista = cobrancasParaTela(
    [
      { dueDate: "2027-01-10", value: 29, status: "RECEIVED", billingType: "PIX", clientPaymentDate: "2027-01-09", invoiceUrl: "https://www.asaas.com/i/1", transactionReceiptUrl: "https://www.asaas.com/comprovantes/1" },
      { dueDate: "2027-02-10", value: 29.9, status: "OVERDUE", invoiceUrl: "https://www.asaas.com/i/2" },
      { dueDate: "2027-03-10", value: 29, status: "PENDING", invoiceUrl: "https://golpe.example/i/3" },
      { dueDate: "2027-04-10", value: 29, status: "REFUNDED", invoiceUrl: "https://www.asaas.com/i/4" },
      { dueDate: "data ruim", value: 29, status: "PENDING" },
      { dueDate: "2027-05-10", value: 29, status: "ALGO_NOVO" },
    ],
    seguro,
  );
  assert.deepEqual(
    lista.map((c) => [c.vencimento, c.situacao, c.rotulo, c.valorCentavos, c.link]),
    [
      ["2027-05-10", "outra", "Outra situação", 2900, null],
      ["2027-04-10", "estornada", "Estornada", 2900, null],
      ["2027-03-10", "aberta", "Aguardando pagamento", 2900, null],
      ["2027-02-10", "vencida", "Vencida", 2990, "https://www.asaas.com/i/2"],
      ["2027-01-10", "paga", "Paga", 2900, "https://www.asaas.com/comprovantes/1"],
    ],
  );
  assert.equal(lista[4].pagaEm, "2027-01-09");
  assert.equal(lista[4].forma, "Pix");
  assert.equal(lista[3].pagaEm, null);
  assert.equal(cobrancasParaTela(lista.map(() => ({ dueDate: "2027-01-01", status: "PENDING" })), seguro, 2).length, 2);
});

// Plano B do webhook (01/12/2026): a conta confere as cobranças no Asaas.
test("conferirPagamentos: pendente com cobrança paga da assinatura atual vira ativa", () => {
  const lista = [{ subscription: "sub_1", status: "RECEIVED", dueDate: "2026-12-01" }];
  assert.deepEqual(conferirPagamentos({ status: "pendente", valido_ate: null }, "sub_1", lista), { status: "ativa", valido_ate: "2027-01-04" });
});

test("conferirPagamentos: ignora cobrança de outra assinatura, não paga ou sem data", () => {
  const lista = [
    { subscription: "sub_antiga", status: "RECEIVED", dueDate: "2026-12-01" },
    { subscription: "sub_1", status: "PENDING", dueDate: "2026-12-01" },
    { subscription: "sub_1", status: "CONFIRMED", dueDate: "01/12/2026" },
  ];
  assert.equal(conferirPagamentos({ status: "pendente", valido_ate: null }, "sub_1", lista), null);
});

test("conferirPagamentos: não mexe em cancelada, suspensa nem ativa já em dia", () => {
  const lista = [{ subscription: "sub_1", status: "RECEIVED", dueDate: "2026-12-01" }];
  assert.equal(conferirPagamentos({ status: "cancelada", valido_ate: "2026-12-10" }, "sub_1", lista), null);
  assert.equal(conferirPagamentos({ status: "suspensa", valido_ate: "2026-12-10" }, "sub_1", lista), null);
  assert.equal(conferirPagamentos({ status: "ativa", valido_ate: "2027-01-04" }, "sub_1", lista), null);
});

test("conferirPagamentos: atrasada só volta a ativa quando a cobrança atrasada foi paga", () => {
  const antiga = { subscription: "sub_1", status: "RECEIVED", dueDate: "2026-12-01" };
  const atual = { status: "atrasada" as const, valido_ate: "2027-01-04" };
  assert.equal(conferirPagamentos(atual, "sub_1", [antiga, { subscription: "sub_1", status: "OVERDUE", dueDate: "2027-01-01" }]), null);
  assert.deepEqual(conferirPagamentos(atual, "sub_1", [antiga, { subscription: "sub_1", status: "RECEIVED", dueDate: "2027-01-01" }]), { status: "ativa", valido_ate: "2027-02-04" });
});
