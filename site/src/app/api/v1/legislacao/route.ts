import { consultarLegislacao } from "@/lib/agentes";
import { limitar, parametros, preVoo, responder } from "@/lib/agentes-http";

/** GET /api/v1/legislacao?cClassTrib=200047 ou ?consulta=restaurante (T65): artigo da lei, reduções e glossário. */
export function GET(request: Request) {
  const limite = limitar(request, "consulta");
  if (limite) return limite;
  return responder(consultarLegislacao(parametros(request, ["cClassTrib", "consulta", "data"])), "uma-hora");
}

export const OPTIONS = preVoo;
