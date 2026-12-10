/**
 * Aprovação humana (T69, etapa 5 do "agentic first"): o assistente de IA PROPÕE uma ação sensível
 * e a pessoa APROVA ou RECUSA no site (Minha conta > Pendências e aprovações).
 *
 * Só funções puras aqui (testadas em aprovacoes.test.ts). Quem grava é o servidor do site
 * (aprovacoes-servidor.ts), com a chave secreta, depois de conferir quem pediu.
 *
 * Ações que pedem aprovação:
 *  - guardar_importacao: guardar no histórico o cálculo de XMLs que o assistente fez na conversa;
 *  - apagar_calculo: apagar um cálculo do histórico.
 * O assistente nunca faz essas ações sozinho por este caminho: só a pessoa, clicando "Aprovar".
 */
import type { NovoCalculo } from "./historico.ts";

export const ACOES = ["guardar_importacao", "apagar_calculo"] as const;
export type Acao = (typeof ACOES)[number];
export type Situacao = "pendente" | "aprovada" | "recusada" | "vencida" | "falhou";

/** Dias que um pedido espera pela pessoa antes de vencer. */
export const DIAS_PARA_VENCER = 7;
/** Pedidos esperando ao mesmo tempo, por conta (o banco também confere). */
export const MAX_PENDENTES = 20;

export type DadosAprovacao = { novo: NovoCalculo } | { calculoId: string; titulo: string } | Record<string, never>;

/** Uma linha de public.aprovacoes_assistente como o site lê. */
export type AprovacaoSalva = {
  id: string;
  acao: Acao;
  resumo: string;
  situacao: Situacao;
  empresa_id: string | null;
  assistente: string | null;
  motivo: string | null;
  criada_em: string;
  vence_em: string;
  decidida_em: string | null;
};

/** Colunas lidas (nunca os dados, que podem ser grandes). */
export const COLUNAS_APROVACAO = "id, acao, resumo, situacao, empresa_id, assistente, motivo, criada_em, vence_em, decidida_em";

/** O que o servidor grava ao criar um pedido. */
export type NovaAprovacao = { acao: Acao; resumo: string; empresa_id: string | null; dados: DadosAprovacao };

export const TITULO_ACAO: Record<Acao, string> = {
  guardar_importacao: "Guardar notas no histórico",
  apagar_calculo: "Apagar um cálculo do histórico",
};

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Resumo mostrado na tela de aprovação (curto, sem XML nem dado de cliente). */
export function resumoGuardar(novo: NovoCalculo, empresa: string | null): string {
  const total = novo.cbs_centavos + novo.ibs_centavos;
  const partes = [
    `${novo.titulo}`,
    empresa ? `empresa ${empresa}` : "sem empresa",
    `CBS ${reais(novo.cbs_centavos)} + IBS ${reais(novo.ibs_centavos)} = ${reais(total)}`,
    novo.itens_com_erro > 0 ? `${novo.itens_com_erro} itens não calculados` : "",
  ].filter(Boolean);
  return partes.join(" · ").slice(0, 400);
}

export function resumoApagar(titulo: string, criadoEm: string): string {
  return `Apagar "${titulo}" (calculado em ${criadoEm.slice(0, 10).split("-").reverse().join("/")})`.slice(0, 400);
}

/** Situação que vale agora (pendente com prazo vencido conta como vencida, mesmo antes da limpeza). */
export function situacaoAgora(a: Pick<AprovacaoSalva, "situacao" | "vence_em">, agora = new Date()): Situacao {
  return a.situacao === "pendente" && new Date(a.vence_em).getTime() <= agora.getTime() ? "vencida" : a.situacao;
}

export type Decisao = "aprovar" | "recusar";

/** Confere o que a tela mandou para decidir um pedido. */
export function lerDecisao(entrada: unknown): { id: string; decisao: Decisao } | { erro: string } {
  if (!entrada || typeof entrada !== "object") return { erro: "Mande o pedido em JSON." };
  const e = entrada as Record<string, unknown>;
  const id = typeof e.id === "string" ? e.id : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return { erro: "Pedido inválido." };
  if (e.decisao !== "aprovar" && e.decisao !== "recusar") return { erro: "Diga se aprova ou recusa." };
  return { id, decisao: e.decisao };
}

/** Confere se o que está guardado em dados serve para a ação (o servidor confere de novo o dono). */
export function dadosValidos(acao: Acao, dados: unknown): boolean {
  if (!dados || typeof dados !== "object") return false;
  const d = dados as Record<string, unknown>;
  if (acao === "apagar_calculo") return typeof d.calculoId === "string" && /^[0-9a-f-]{36}$/i.test(d.calculoId);
  const novo = d.novo as Record<string, unknown> | undefined;
  return Boolean(novo) && novo!.origem === "xml" && typeof novo!.titulo === "string" && Number.isInteger(novo!.cbs_centavos) && Number.isInteger(novo!.ibs_centavos);
}

/** Texto da situação para a pessoa e para o assistente. */
export const EXPLICACAO_SITUACAO_APROVACAO: Record<Situacao, string> = {
  pendente: "Esperando a pessoa aprovar ou recusar no site.",
  aprovada: "A pessoa aprovou e a ação foi feita.",
  recusada: "A pessoa recusou. Nada foi feito.",
  vencida: `Ninguém decidiu em ${DIAS_PARA_VENCER} dias. Nada foi feito; peça de novo se ainda fizer sentido.`,
  falhou: "A pessoa aprovou, mas a ação não deu certo (veja o motivo). Nada foi mudado.",
};
