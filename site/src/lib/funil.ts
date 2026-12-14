/**
 * Funil medido (T22): soma 1 num contador do dia para cada etapa.
 *
 * Sem dado pessoal nenhum: não manda IP próprio, cookie, e-mail nem identificador.
 * O banco só guarda "dia · etapa · total" (tabela public.funil_diario). Sem as
 * variáveis do Supabase, não faz nada. Nunca atrapalha a tela: erros são ignorados.
 */
export type EventoFunil =
  | "visita"
  | "calculo_gratis"
  | "cadastro"
  | "assinatura"
  | "cancelamento"
  | "importacao_inicio"
  | "importacao_resultado"
  | "relatorio";

/** Etapas que o navegador pode contar. Assinatura e cancelamento só o servidor conta (webhook do Asaas). */
export const EVENTOS_DO_NAVEGADOR = ["visita", "calculo_gratis", "cadastro", "importacao_inicio", "importacao_resultado", "relatorio"] as const;

/**
 * Do navegador (visita, cálculo grátis, cadastro, importação, relatório).
 * T73: passa pela rota /api/funil do próprio site, que tem limite por IP e só ela fala com o banco.
 */
export function contarEvento(evento: (typeof EVENTOS_DO_NAVEGADOR)[number]): void {
  if (typeof fetch === "undefined") return;
  fetch("/api/funil", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ evento }),
    keepalive: true, // conta mesmo se a pessoa sair da página em seguida
    credentials: "omit",
  }).catch(() => {});
}

/** Uma visita por aba do navegador (não conta cada página nem cada recarga). */
export function contarVisita(): void {
  try {
    if (sessionStorage.getItem("funil:visita")) return;
    sessionStorage.setItem("funil:visita", "1");
  } catch {
    return; // sem sessionStorage não dá para evitar contar em dobro: melhor não contar
  }
  contarEvento("visita");
}
