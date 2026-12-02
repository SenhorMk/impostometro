/**
 * Regras da assinatura (T14) que não dependem do Asaas nem do banco, para poder testar.
 *
 * Como o acesso funciona:
 *  - cada pagamento confirmado libera até o vencimento da cobrança + 1 mês + TOLERANCIA_DIAS;
 *  - cobrança atrasada só muda o status (o acesso vai até o fim do que já foi pago);
 *  - cancelar não corta na hora: vale até o fim do mês pago;
 *  - estorno ou contestação do cartão suspende na hora.
 *
 * Quem chama confere antes se o aviso é da assinatura atual da pessoa (e não de uma antiga).
 */

export const TOLERANCIA_DIAS = 3;

export type StatusAssinatura = "pendente" | "ativa" | "atrasada" | "cancelada" | "suspensa";
export type Assinatura = { status: StatusAssinatura; valido_ate: string | null };

/** Preço do plano em centavos. ASSINATURA_PRECO_CENTAVOS permite o teste real de R$ 1 (T14). */
export function precoCentavos(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.ASSINATURA_PRECO_CENTAVOS);
  return Number.isInteger(n) && n >= 100 ? n : 2900; // Suposição: R$ 29/mês até a decisão do T04
}

/** Data de hoje no horário de Brasília (AAAA-MM-DD). */
export function hojeBrasil(agora = new Date()): string {
  return new Date(agora.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
}

/** "2027-01-31" + 1 mês = "2027-02-28" (sem pular para março). */
export function somarMes(data: string): string {
  const [a, m, d] = data.split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m, Math.min(d, ultimoDia))).toISOString().slice(0, 10);
}

export function somarDias(data: string, dias: number): string {
  const t = Date.parse(`${data}T00:00:00Z`) + dias * 86400_000;
  return new Date(t).toISOString().slice(0, 10);
}

export function temAcesso(a: Assinatura | null, hoje = hojeBrasil()): boolean {
  if (!a || !a.valido_ate || a.status === "suspensa" || a.status === "pendente") return false;
  return a.valido_ate >= hoje;
}

/** O que um aviso do Asaas muda na assinatura. null = aviso que não muda nada. */
export function aplicarEvento(
  atual: Assinatura,
  evento: string,
  pagamento?: { dueDate?: string },
): Assinatura | null {
  switch (evento) {
    case "PAYMENT_CONFIRMED":
    case "PAYMENT_RECEIVED": {
      if (!pagamento?.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(pagamento.dueDate)) return null;
      const novo = somarDias(somarMes(pagamento.dueDate), TOLERANCIA_DIAS);
      // Segurança (01/12/2026): assinatura suspensa por estorno só volta com um pagamento que
      // estenda o acesso. Reenviar o aviso de um mês antigo (já pago antes do estorno) não reativa.
      if (atual.status === "suspensa" && atual.valido_ate && novo <= atual.valido_ate) return null;
      const valido_ate = atual.valido_ate && atual.valido_ate > novo ? atual.valido_ate : novo;
      return { status: "ativa", valido_ate };
    }
    case "PAYMENT_OVERDUE":
      return atual.status === "cancelada" ? null : { ...atual, status: "atrasada" };
    case "PAYMENT_REFUNDED":
    case "PAYMENT_CHARGEBACK_REQUESTED":
      return { ...atual, status: "suspensa" };
    case "SUBSCRIPTION_DELETED":
    case "SUBSCRIPTION_INACTIVATED":
      return { ...atual, status: "cancelada" };
    default:
      return null;
  }
}

/**
 * Segurança (revisão de 01/12/2026): o webhook só aplica um aviso depois de conferir no próprio
 * Asaas que ele é verdade. Antes só o "pagamento confirmado" era conferido; agora atrasos,
 * estornos e cancelamentos também. Assim, mesmo com o token do webhook vazado, ninguém
 * consegue cancelar ou suspender a assinatura de outra pessoa com um aviso falso.
 *
 * `cobranca`: a cobrança lida no Asaas (avisos PAYMENT_*). `assinatura`: a assinatura lida no
 * Asaas (avisos SUBSCRIPTION_*), ou "nao-existe" se o Asaas respondeu 404.
 * Devolve true se o aviso confere com o que o Asaas diz agora.
 */
export const STATUS_QUE_CONFIRMAM: Record<string, ReadonlySet<string>> = {
  PAYMENT_CONFIRMED: new Set(["CONFIRMED", "RECEIVED", "RECEIVED_IN_CASH"]),
  PAYMENT_RECEIVED: new Set(["CONFIRMED", "RECEIVED", "RECEIVED_IN_CASH"]),
  PAYMENT_OVERDUE: new Set(["OVERDUE"]),
  PAYMENT_REFUNDED: new Set(["REFUNDED", "REFUND_REQUESTED", "REFUND_IN_PROGRESS"]),
  PAYMENT_CHARGEBACK_REQUESTED: new Set(["CHARGEBACK_REQUESTED", "CHARGEBACK_DISPUTE", "AWAITING_CHARGEBACK_REVERSAL"]),
};

export function avisoConfere(
  evento: string,
  assinaturaId: string,
  conferido: { cobranca?: { status?: string; subscription?: string | null } | null; assinatura?: { status?: string; deleted?: boolean } | "nao-existe" | null },
): boolean {
  const esperados = STATUS_QUE_CONFIRMAM[evento];
  if (esperados) {
    const c = conferido.cobranca;
    return Boolean(c && c.subscription === assinaturaId && c.status && esperados.has(c.status));
  }
  if (evento === "SUBSCRIPTION_DELETED" || evento === "SUBSCRIPTION_INACTIVATED") {
    const a = conferido.assinatura;
    if (a === "nao-existe") return true;
    return Boolean(a && (a.deleted === true || (a.status !== undefined && a.status !== "ACTIVE")));
  }
  return false;
}

/** O aviso precisa ler uma cobrança ("cobranca"), a assinatura ("assinatura") ou nada (aviso que não muda nada). */
export function oQueConferir(evento: string): "cobranca" | "assinatura" | null {
  if (STATUS_QUE_CONFIRMAM[evento]) return "cobranca";
  if (evento === "SUBSCRIPTION_DELETED" || evento === "SUBSCRIPTION_INACTIVATED") return "assinatura";
  return null;
}

/**
 * Plano B do webhook (01/12/2026): se o aviso do Asaas não chegou (token errado, site fora do ar,
 * fila pausada), a página da conta confere as cobranças direto no Asaas e ativa a assinatura.
 *
 * Recebe a assinatura guardada e a lista de cobranças lida agora no Asaas (com a chave do site,
 * então ninguém consegue forjá-la). Só olha cobranças pagas da assinatura ATUAL e só mexe em
 * assinatura "pendente" ou "atrasada": cancelamento, estorno e suspensão continuam só pelo webhook.
 * Usa a mesma regra do aviso "pagamento confirmado" (aplicarEvento), com a cobrança paga de
 * vencimento mais recente. Devolve a assinatura nova, ou null se não há nada a mudar.
 */
export function conferirPagamentos(atual: Assinatura, assinaturaId: string, lista: CobrancaAsaas[]): Assinatura | null {
  if (atual.status !== "pendente" && atual.status !== "atrasada") return null;
  const pagos = STATUS_QUE_CONFIRMAM.PAYMENT_CONFIRMED;
  const vencimentos = lista
    .filter((c) => c.subscription === assinaturaId && c.status && pagos.has(c.status))
    .map((c) => data(c.dueDate))
    .filter((d): d is string => d !== null)
    .sort();
  const ultimo = vencimentos.at(-1);
  if (!ultimo) return null;
  const novo = aplicarEvento(atual, "PAYMENT_CONFIRMED", { dueDate: ultimo });
  if (!novo || (novo.status === atual.status && novo.valido_ate === atual.valido_ate)) return null;
  // Atrasada só volta a ativa se apareceu um pagamento que estende o acesso (a cobrança atrasada
  // foi paga). A paga de um mês antigo não apaga o atraso da mais nova.
  if (atual.status === "atrasada" && (!novo.valido_ate || (atual.valido_ate !== null && novo.valido_ate <= atual.valido_ate))) return null;
  return novo;
}

// ----------------------------------------------------------------------------------------
// Cobranças na conta (área da conta, 01/12/2026): a lista vem do Asaas na hora, não fica guardada.

/** Como o Asaas descreve uma cobrança (só os campos que a conta mostra). */
export type CobrancaAsaas = {
  id?: string;
  dueDate?: string;
  value?: number;
  status?: string;
  paymentDate?: string | null;
  clientPaymentDate?: string | null;
  billingType?: string;
  subscription?: string | null;
  invoiceUrl?: string | null;
  transactionReceiptUrl?: string | null;
};

export type SituacaoCobranca = "paga" | "aberta" | "vencida" | "estornada" | "outra";

/** Uma cobrança pronta para a tela, em português e sem nada além do necessário. */
export type Cobranca = {
  vencimento: string;
  valorCentavos: number;
  situacao: SituacaoCobranca;
  rotulo: string;
  pagaEm: string | null;
  forma: string | null;
  /** fatura (para pagar) ou comprovante (já paga), sempre um link HTTPS do próprio Asaas */
  link: string | null;
};

const SITUACOES: Record<string, [SituacaoCobranca, string]> = {
  RECEIVED: ["paga", "Paga"],
  CONFIRMED: ["paga", "Paga"],
  RECEIVED_IN_CASH: ["paga", "Paga"],
  PENDING: ["aberta", "Aguardando pagamento"],
  AWAITING_RISK_ANALYSIS: ["aberta", "Em análise pelo Asaas"],
  OVERDUE: ["vencida", "Vencida"],
  REFUNDED: ["estornada", "Estornada"],
  REFUND_REQUESTED: ["estornada", "Estorno pedido"],
  REFUND_IN_PROGRESS: ["estornada", "Estorno em andamento"],
  CHARGEBACK_REQUESTED: ["estornada", "Contestada no cartão"],
  CHARGEBACK_DISPUTE: ["estornada", "Contestada no cartão"],
  AWAITING_CHARGEBACK_REVERSAL: ["estornada", "Contestada no cartão"],
};

const FORMAS: Record<string, string> = { PIX: "Pix", CREDIT_CARD: "Cartão de crédito", BOLETO: "Boleto", UNDEFINED: "" };

const data = (d: unknown): string | null => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null);

/**
 * Converte a lista do Asaas para a tela: mais recente primeiro, no máximo `limite` itens.
 * `linkSeguro` decide quais links podem ir para a pessoa (só HTTPS do Asaas: ver asaas.ts).
 */
export function cobrancasParaTela(lista: CobrancaAsaas[], linkSeguro: (l: unknown) => string | null, limite = 24): Cobranca[] {
  return lista
    .filter((c) => data(c.dueDate))
    .map((c): Cobranca => {
      const [situacao, rotulo] = SITUACOES[c.status ?? ""] ?? ["outra", "Outra situação"];
      const valor = typeof c.value === "number" && Number.isFinite(c.value) ? Math.round(c.value * 100) : 0;
      return {
        vencimento: data(c.dueDate)!,
        valorCentavos: valor,
        situacao,
        rotulo,
        pagaEm: situacao === "paga" ? (data(c.clientPaymentDate) ?? data(c.paymentDate)) : null,
        forma: (situacao === "paga" && FORMAS[c.billingType ?? ""]) || null,
        link: linkSeguro(situacao === "paga" ? (c.transactionReceiptUrl ?? c.invoiceUrl) : situacao === "estornada" ? null : c.invoiceUrl),
      };
    })
    .sort((a, b) => (a.vencimento < b.vencimento ? 1 : a.vencimento > b.vencimento ? -1 : 0))
    .slice(0, limite);
}
