import { CorpoInvalido, lerJson, limitarPorIp } from "@/lib/limite";
import { MENSAGENS_LISTA, processarSaida } from "@/lib/lista-espera";
import { admin } from "@/lib/supabase-servidor";

/**
 * POST /api/lista-espera/sair  (T49)
 * Corpo: { token }. O token vem do link do e-mail de aviso e só é aceito aqui, por POST, depois
 * de a pessoa tocar em "Confirmar saída" na página /lista-espera/sair. Abrir o link (ou a
 * pré-visualização do programa de e-mail) não apaga nada. A saída apaga a inscrição na hora.
 */
export async function POST(request: Request) {
  const limite = limitarPorIp(request, "lista-espera-sair", 10);
  if (limite) return limite;

  let corpo: unknown;
  try {
    corpo = await lerJson(request, 1_024);
  } catch (e) {
    return Response.json({ ok: false, mensagem: MENSAGENS_LISTA.corpo }, { status: e instanceof CorpoInvalido ? e.status : 400, headers: { "Cache-Control": "no-store" } });
  }

  const sb = admin();
  const r = await processarSaida(corpo, {
    segredo: process.env.LISTA_ESPERA_SEGREDO,
    sair: sb ? async (args) => await sb.rpc("lista_espera_sair", args) : null,
  });
  if (r.aviso) console.warn(`[lista-espera] saída indisponível: ${r.aviso}`);
  return Response.json({ ok: r.ok, mensagem: r.mensagem }, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
