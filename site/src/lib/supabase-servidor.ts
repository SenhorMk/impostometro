/**
 * Supabase no SERVIDOR (T14). Só para rotas de API.
 *
 * - admin(): usa a chave SECRETA (SUPABASE_SECRET_KEY), que passa por cima das regras do banco.
 *   Fica só na Vercel, nunca no navegador nem no git. Usada para gravar a assinatura.
 * - usuarioDoPedido(): descobre quem está logado pelo token que o navegador manda
 *   em "Authorization: Bearer ...", conferindo com o Supabase. Só aceita a SESSÃO DO SITE:
 *   token de assistente de IA (OAuth do T67, com client_id) é recusado aqui, para nenhum
 *   assistente usar rotas da pessoa (assinatura, chaves, aprovações, permissões, importação).
 *   O conector com login confere o token dele em agentes-oauth.ts (autenticar), não aqui.
 */
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

let clienteAdmin: SupabaseClient | null | undefined;

export function admin(): SupabaseClient | null {
  if (clienteAdmin !== undefined) return clienteAdmin;
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  clienteAdmin = url && chave ? createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return clienteAdmin;
}

/**
 * O token é de um assistente de IA (OAuth, campo client_id)? Lê os campos SEM conferir a
 * assinatura, o que basta para RECUSAR: tirar o client_id de um token verdadeiro quebra a
 * assinatura e o Supabase recusa depois em getUser. Revisão de segurança 3 (dez/2026).
 */
export function tokenDeAssistente(token: string): boolean {
  try {
    const parte = token.split(".")[1];
    if (!parte) return false;
    const base64 = parte.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(parte.length / 4) * 4, "=");
    const campos = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))));
    return Boolean(campos) && typeof campos === "object" && campos.client_id !== undefined && campos.client_id !== null;
  } catch {
    return false;
  }
}

export async function usuarioDoPedido(request: Request): Promise<User | null> {
  const token = request.headers.get("authorization")?.trim().replace(/^Bearer\s+/i, "");
  const sb = admin();
  if (!token || !sb) return null;
  // Rotas da pessoa só aceitam a sessão do site (nunca o token de um assistente de IA).
  if (tokenDeAssistente(token)) return null;
  const { data, error } = await sb.auth.getUser(token);
  return error ? null : data.user;
}
