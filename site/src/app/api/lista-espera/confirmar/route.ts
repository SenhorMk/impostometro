import { registrarBloqueio } from "@/lib/auditoria";
import { CorpoInvalido, lerJson, limitarPorIp } from "@/lib/limite";
import { MENSAGENS_LISTA, processarConfirmacao } from "@/lib/lista-espera";
import { admin } from "@/lib/supabase-servidor";

/**
 * POST /api/lista-espera/confirmar  (T54). Corpo: { token } do link do e-mail de confirmação.
 * A página /lista-espera/confirmar lê o token do fragmento (#t=) e só manda depois do clique em
 * "Confirmar meu e-mail": abrir o link (ou o antivírus do e-mail abrir) não confirma nada.
 * Respostas: 200 (confirmada ou já estava), 400 (token inválido), 404 (saiu da lista ou venceu),
 * 410 (link de mais de 48 horas), 503 (sem configuração ou banco fora). Nunca registra token ou corpo.
 */
export async function POST(request: Request) {
  const limite = limitarPorIp(request, "lista-espera-confirmar", 10);
  if (limite) {
    registrarBloqueio(request, "limite_de_pedidos", "lista-espera-confirmar");
    return limite;
  }

  let corpo: unknown;
  try {
    corpo = await lerJson(request, 1_024);
  } catch (e) {
    return Response.json({ ok: false, mensagem: MENSAGENS_LISTA.corpo }, { status: e instanceof CorpoInvalido ? e.status : 400, headers: { "Cache-Control": "no-store" } });
  }

  const sb = admin();
  const r = await processarConfirmacao(corpo, {
    segredo: process.env.LISTA_ESPERA_SEGREDO,
    segredoAnterior: process.env.LISTA_ESPERA_SEGREDO_ANTERIOR,
    confirmar: sb ? async (args) => await sb.rpc("lista_espera_confirmar", args) : null,
  });

  if (r.aviso) console.warn(`[lista-espera] confirmação indisponível: ${r.aviso}`);
  return Response.json({ ok: r.ok, mensagem: r.mensagem }, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
