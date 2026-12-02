import { registrarBloqueio } from "@/lib/auditoria";
import { CorpoInvalido, lerJson, limitarPorIp } from "@/lib/limite";
import { conferirCaptcha, ipDoVisitante, MENSAGENS_LISTA, processarSaida, processarSaidaPorEmail } from "@/lib/lista-espera";
import { URL_SITE } from "@/lib/seo";
import { admin } from "@/lib/supabase-servidor";

/**
 * POST /api/lista-espera/sair  (T49). Dois jeitos de sair, sem conta:
 * - { token }: do link do e-mail de aviso (a página /lista-espera/sair lê do fragmento #t= e só
 *   manda depois do clique em "Confirmar saída"; abrir o link não apaga nada).
 * - { email, captcha }: antes do aviso, pelo formulário da mesma página. Resposta igual esteja o
 *   e-mail na lista ou não; CAPTCHA conferido no servidor e os mesmos limites da inscrição.
 * A saída apaga a inscrição na hora. Nunca registra e-mail, token ou corpo.
 */
export async function POST(request: Request) {
  const limite = limitarPorIp(request, "lista-espera-sair", 10);
  if (limite) {
    registrarBloqueio(request, "limite_de_pedidos", "lista-espera-sair");
    return limite;
  }

  let corpo: unknown;
  try {
    corpo = await lerJson(request, 4_096);
  } catch (e) {
    return Response.json({ ok: false, mensagem: MENSAGENS_LISTA.corpo }, { status: e instanceof CorpoInvalido ? e.status : 400, headers: { "Cache-Control": "no-store" } });
  }

  const sb = admin();
  const porToken = Boolean(corpo && typeof corpo === "object" && "token" in corpo);
  const ip = ipDoVisitante(request);
  const hostnames = process.env.NODE_ENV === "production" ? [URL_SITE.hostname] : [];
  const r = porToken
    ? await processarSaida(corpo, {
        segredo: process.env.LISTA_ESPERA_SEGREDO,
        segredoAnterior: process.env.LISTA_ESPERA_SEGREDO_ANTERIOR,
        sair: sb ? async (args) => await sb.rpc("lista_espera_sair", args) : null,
      })
    : await processarSaidaPorEmail(corpo, {
        segredoCaptcha: process.env.TURNSTILE_SECRET_KEY,
        segredo: process.env.LISTA_ESPERA_SEGREDO,
        sairPorEmail: sb ? async (args) => await sb.rpc("lista_espera_sair_email", args) : null,
        conferir: (segredo, token) => conferirCaptcha(segredo, token, { ip, hostnames }),
        ip,
      });

  if (r.aviso) console.warn(`[lista-espera] saída indisponível: ${r.aviso}`);
  if (r.bloqueio) registrarBloqueio(request, r.bloqueio, "lista-espera-sair");
  return Response.json(
    { ok: r.ok, mensagem: r.mensagem, ...(r.campo ? { campo: r.campo } : {}) },
    { status: r.status, headers: { "Cache-Control": "no-store", ...(r.status === 429 ? { "Retry-After": "3600" } : {}) } },
  );
}
