import tabela from "../dados/aliquotas.json" with { type: "json" };
import { INICIO_COBRANCA } from "./calendario.ts";

export type PeriodoAliquota = (typeof tabela.periodos)[number];

/** Escolhe as alíquotas vigentes na data da venda (formato AAAA-MM-DD). */
export function aliquotasPara(data: string): PeriodoAliquota | null {
  return (
    tabela.periodos.find((p) => p.vigenciaInicio <= data && data <= p.vigenciaFim) ?? null
  );
}

export const VERSAO_TABELA = tabela.versaoTabela;

/**
 * Frase curta que explica por que a alíquota ainda é provisória (vem de aliquotas.json).
 * Fica num lugar só para o aviso não ficar velho em alguma tela quando a tabela mudar.
 */
export function avisoProvisorio(periodo: { status: string; aviso?: string } | null | undefined): string {
  if (!periodo || periodo.status !== "provisorio") return "";
  return periodo.aviso ?? "a alíquota ainda pode mudar.";
}

/**
 * Como chamar a alíquota de 2027 num texto corrido: "a alíquota provisória de 2027" enquanto
 * não houver norma publicada, ou "a alíquota de 2027 fixada pela <norma>" depois (vem de aliquotas.json).
 */
export function descricaoAliquota(periodo: { status: string; norma?: string } | null | undefined, ano: string): string {
  if (!periodo || periodo.status === "provisorio") return `a alíquota provisória de ${ano}`;
  return periodo.norma ? `a alíquota de ${ano} fixada pela ${periodo.norma}` : `a alíquota oficial de ${ano}`;
}

/** Aviso do período vigente no primeiro dia da cobrança (1º/3/2027, lib/calendario.ts). */
export const AVISO_ALIQUOTA_2027 = avisoProvisorio(aliquotasPara(INICIO_COBRANCA));

export const DESCRICAO_ALIQUOTA_2027 = descricaoAliquota(aliquotasPara(INICIO_COBRANCA), "2027");
