import { consultarLegislacao } from "@/lib/agentes";
import { parametros, preVoo } from "@/lib/agentes-http";
import { controlar } from "@/lib/agentes-acesso";

/** GET /api/v1/legislacao?cClassTrib=200047 ou ?consulta=restaurante (T65): artigo da lei, reduções e glossário. */
export async function GET(request: Request) {
  const acesso = await controlar(request, "consulta", "legislacao");
  if ("resposta" in acesso) return acesso.resposta;
  return acesso.responder(consultarLegislacao(parametros(request, ["cClassTrib", "consulta", "data"])), "uma-hora");
}

export const OPTIONS = preVoo;
