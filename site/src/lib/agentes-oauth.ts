/**
 * Login do conector de IA (T67): OAuth 2.1, como pede a especificação do MCP.
 *
 * Quem faz o login é o próprio Supabase do site (servidor OAuth 2.1 do Supabase Auth). O
 * caminho, quando a pessoa adiciona o conector com login no Claude ou no ChatGPT:
 *  1. o assistente chama /api/mcp/conta sem token → respondemos 401 e o cabeçalho
 *     WWW-Authenticate aponta para os "metadados do recurso" (RFC 9728);
 *  2. os metadados dizem quem faz o login: o Supabase do site;
 *  3. o assistente se registra sozinho no Supabase e abre a página de login dele, que manda a
 *     pessoa para /oauth/consent no NOSSO site: ela entra na conta e clica em "Autorizar";
 *  4. o Supabase entrega ao assistente um token da conta (1 hora, renovável), com o campo
 *     client_id dizendo qual assistente é;
 *  5. cada pedido a /api/mcp/conta traz o token; aqui conferimos com o Supabase e lemos as
 *     permissões da conta.
 *
 * Só aceitamos token de assistente (com client_id): a sessão normal do site não serve aqui.
 * Os dados são lidos com o próprio token (RLS do banco), nunca com a chave secreta.
 */
import type { User } from "@supabase/supabase-js";
import { URL_PUBLICA } from "./agentes.ts";
import { lerPermissoes, type Permissoes } from "./agentes-permissoes.ts";
import { admin } from "./supabase-servidor.ts";

export const CAMINHO_CONECTOR_CONTA = "/api/mcp/conta";
export const URL_CONECTOR_CONTA = `${URL_PUBLICA}${CAMINHO_CONECTOR_CONTA}`;
export const URL_METADADOS_RECURSO = `${URL_PUBLICA}/.well-known/oauth-protected-resource${CAMINHO_CONECTOR_CONTA}`;

/** Endereço do Supabase do site (o mesmo que o navegador usa). */
export function urlSupabase(env: Record<string, string | undefined> = process.env): string | null {
  const url = (env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || "").trim().replace(/\/$/, "");
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url) ? url : null;
}

/** Quem emite os tokens (o "issuer" do servidor OAuth do Supabase). */
export function servidorDeAutorizacao(env: Record<string, string | undefined> = process.env): string | null {
  const url = urlSupabase(env);
  return url ? `${url}/auth/v1` : null;
}

/** Metadados do recurso protegido (RFC 9728), lidos pelo assistente antes do login. */
export function metadadosDoRecurso(env: Record<string, string | undefined> = process.env) {
  const as = servidorDeAutorizacao(env);
  return {
    resource: URL_CONECTOR_CONTA,
    authorization_servers: as ? [as] : [],
    scopes_supported: ["email"],
    bearer_methods_supported: ["header"],
    resource_name: "Calcula Reforma: sua conta (CBS e IBS das suas notas)",
    resource_documentation: `${URL_PUBLICA}/ia#conta`,
    resource_policy_uri: `${URL_PUBLICA}/privacidade`,
    resource_tos_uri: `${URL_PUBLICA}/termos`,
  };
}

/** Lê o token do cabeçalho Authorization: Bearer ... */
export function tokenDoPedido(request: Request): string | null {
  const m = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]*)$/i.exec(request.headers.get("authorization")?.trim() ?? "");
  return m ? m[1] : null;
}

/**
 * Campos do token (sem conferir a assinatura). SÓ usar depois de o Supabase ter confirmado
 * que o token vale (auth.getUser), como em autenticar() abaixo.
 */
export function camposDoToken(token: string): Record<string, unknown> | null {
  try {
    const parte = token.split(".")[1];
    const base64 = parte.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(parte.length / 4) * 4, "=");
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))));
    return json && typeof json === "object" && !Array.isArray(json) ? json : null;
  } catch {
    return null;
  }
}

export const clienteDoToken = (token: string): string | null => {
  const c = camposDoToken(token)?.client_id;
  return typeof c === "string" && c.length > 0 && c.length <= 100 ? c : null;
};

export type Autenticado = { ok: true; usuario: User; token: string; clienteId: string; permissoes: Permissoes };
export type NaoAutenticado = { ok: false; status: 401 | 403 | 503; codigo: "invalid_token" | "insufficient_scope" | "indisponivel"; mensagem: string };

/** Confere o token com o Supabase e devolve a conta, o assistente e as permissões. */
export async function autenticar(request: Request): Promise<Autenticado | NaoAutenticado> {
  const sb = admin();
  if (!sb || !servidorDeAutorizacao()) return { ok: false, status: 503, codigo: "indisponivel", mensagem: "O login de assistentes ainda não está ligado neste site." };
  const token = tokenDoPedido(request);
  if (!token) return { ok: false, status: 401, codigo: "invalid_token", mensagem: "Entre na sua conta do Calcula Reforma para usar este conector." };
  let usuario: User | null = null;
  try {
    const { data, error } = await sb.auth.getUser(token);
    usuario = error ? null : data.user;
  } catch {
    return { ok: false, status: 503, codigo: "indisponivel", mensagem: "Não deu para conferir o login agora. Tente de novo em instantes." };
  }
  if (!usuario) return { ok: false, status: 401, codigo: "invalid_token", mensagem: "O acesso venceu ou foi cancelado. Conecte de novo." };
  const clienteId = clienteDoToken(token);
  if (!clienteId)
    return { ok: false, status: 403, codigo: "insufficient_scope", mensagem: "Este endereço só aceita o acesso autorizado para assistentes de IA (OAuth), não a sessão do site." };
  return { ok: true, usuario, token, clienteId, permissoes: lerPermissoes(usuario.app_metadata) };
}

/** Cabeçalho WWW-Authenticate (RFC 6750 + RFC 9728). */
export function cabecalhoAutenticacao(falha?: Pick<NaoAutenticado, "codigo" | "mensagem">): string {
  const partes = [`resource_metadata="${URL_METADADOS_RECURSO}"`, `scope="email"`];
  if (falha && falha.codigo !== "indisponivel") partes.unshift(`error="${falha.codigo}"`, `error_description="${falha.mensagem.replace(/"/g, "'")}"`);
  return `Bearer ${partes.join(", ")}`;
}
