import { admin } from "@/lib/supabase-servidor";
import { EVENTOS_DO_NAVEGADOR } from "@/lib/funil";
import { lerJson, limitarPorIp } from "@/lib/limite";

/**
 * POST /api/funil  { evento: "visita" | "calculo_gratis" | ... }
 *
 * T73: o navegador não chama mais o banco direto. Antes, qualquer pessoa com a chave pública
 * podia somar quantas visitas quisesse no funil (aviso do Supabase "contar_evento pode ser
 * chamada sem login"). Agora a soma passa por aqui, com limite por IP, e só o servidor
 * (chave secreta) pode chamar contar_evento (SQL 20261214120000_funil_pelo_servidor.sql).
 *
 * Sem dado pessoal: o IP só serve para o limite, na memória, por 1 minuto; não vai para o banco.
 * Nunca atrapalha a tela: responde 204 mesmo quando não conta.
 */
export async function POST(request: Request) {
  // Uma pessoa de verdade gera poucos eventos por minuto (visita, cálculo, cadastro...).
  const limite = limitarPorIp(request, "funil", 30);
  if (limite) return limite;
  let corpo: unknown;
  try {
    corpo = await lerJson(request, 256);
  } catch {
    return new Response(null, { status: 400 });
  }
  const evento = corpo && typeof corpo === "object" ? (corpo as { evento?: unknown }).evento : undefined;
  if (typeof evento !== "string" || !(EVENTOS_DO_NAVEGADOR as readonly string[]).includes(evento)) {
    return new Response(null, { status: 400 });
  }
  const sb = admin();
  if (sb) await sb.rpc("contar_evento", { evento }).then(() => {}, () => {});
  return new Response(null, { status: 204 });
}
