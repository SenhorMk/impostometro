/**
 * Monitoramento de erros (T07) com o Sentry, só quando SENTRY_DSN estiver configurado.
 *
 * Privacidade: não manda IP, cookies nem cabeçalhos (sendDefaultPii: false) e apaga o
 * corpo dos pedidos antes de enviar (ali podem estar valores de venda e notas).
 * Sem rastreamento de desempenho nem gravação de tela: só erros.
 */
import type { ErrorEvent } from "@sentry/nextjs";

export const DSN_SENTRY = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN || "";

/**
 * Tira de um endereço tudo depois de "?" e "#". Segurança (01/12/2026): os links de login e de
 * senha nova chegam com um código de uso único no endereço (token_hash, code, access_token); se
 * um erro acontecesse nessa hora, o endereço completo iria para o Sentry.
 */
export function semParametros(url: unknown): unknown {
  return typeof url === "string" ? url.replace(/[?#][\s\S]*$/, "") : url;
}

export function limparEvento(evento: ErrorEvent): ErrorEvent {
  if (evento.request) {
    delete evento.request.data;
    delete evento.request.cookies;
    delete evento.request.headers;
    if (evento.request.query_string) evento.request.query_string = "[removido]";
    if (evento.request.url) evento.request.url = semParametros(evento.request.url) as string;
  }
  for (const migalha of evento.breadcrumbs ?? []) {
    const d = migalha.data as Record<string, unknown> | undefined;
    if (!d) continue;
    for (const campo of ["url", "from", "to"]) if (campo in d) d[campo] = semParametros(d[campo]);
  }
  delete evento.user;
  return evento;
}

export const opcoesSentry = {
  dsn: DSN_SENTRY,
  environment: process.env.NEXT_PUBLIC_AMBIENTE || "local",
  sendDefaultPii: false,
  tracesSampleRate: 0,
  beforeSend: limparEvento,
};
