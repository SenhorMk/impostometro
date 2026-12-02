import { registrarBloqueio } from "@/lib/auditoria";
import { CorpoInvalido, lerJson, limitarPorIp } from "@/lib/limite";
import { conferirCaptcha, ipDoVisitante, MENSAGENS_LISTA, processarInscricao } from "@/lib/lista-espera";
import { URL_SITE } from "@/lib/seo";
import { admin } from "@/lib/supabase-servidor";

/**
 * POST /api/lista-espera  (T49)
 * Corpo: { email, aceite: true, versao, captcha, origem? }. Não precisa de login.
 * Respostas: 200 { ok: true, mensagem } (igual para e-mail novo ou já inscrito),
 * 400 { ok: false, mensagem, campo? } (dado inválido ou CAPTCHA recusado), 429 (limite),
 * 503 (sem configuração, Cloudflare ou banco fora).
 * As regras estão em lib/lista-espera.ts (processarInscricao). Nunca registra e-mail, token ou corpo.
 */
export async function POST(request: Request) {
  // 1ª barreira (barata, por instância). A barreira compartilhada é a tabela no banco.
  const rapido = limitarPorIp(request, "lista-espera", 10);
  if (rapido) {
    registrarBloqueio(request, "limite_de_pedidos", "lista-espera");
    return rapido;
  }

  let corpo: unknown;
  try {
    corpo = await lerJson(request, 4_096);
  } catch (e) {
    return Response.json({ ok: false, mensagem: MENSAGENS_LISTA.corpo }, { status: e instanceof CorpoInvalido ? e.status : 400, headers: { "Cache-Control": "no-store" } });
  }

  const ip = ipDoVisitante(request);
  const sb = admin();
  // Em produção, o token do Turnstile tem de ter sido gerado no domínio do site.
  const hostnames = process.env.NODE_ENV === "production" ? [URL_SITE.hostname] : [];
  const r = await processarInscricao(corpo, {
    segredoCaptcha: process.env.TURNSTILE_SECRET_KEY,
    segredo: process.env.LISTA_ESPERA_SEGREDO,
    inscrever: sb ? async (args) => await sb.rpc("lista_espera_inscrever", args) : null,
    conferir: (segredo, token) => conferirCaptcha(segredo, token, { ip, hostnames }),
    ip,
  });

  if (r.aviso) console.warn(`[lista-espera] indisponível: ${r.aviso}`);
  if (r.bloqueio) registrarBloqueio(request, r.bloqueio, "lista-espera");
  return Response.json(
    { ok: r.ok, mensagem: r.mensagem, ...(r.campo ? { campo: r.campo } : {}) },
    { status: r.status, headers: { "Cache-Control": "no-store", ...(r.status === 429 ? { "Retry-After": "3600" } : {}) } },
  );
}
