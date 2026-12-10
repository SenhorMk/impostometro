import { consultarAliquotas } from "@/lib/agentes";
import { limitar, parametros, preVoo, responder } from "@/lib/agentes-http";

/** GET /api/v1/aliquotas?data=2027-01-15 (T65): alíquotas cheias vigentes, status e fontes. */
export function GET(request: Request) {
  const limite = limitar(request, "consulta");
  if (limite) return limite;
  return responder(consultarAliquotas(parametros(request, ["data"])), "uma-hora");
}

export const OPTIONS = preVoo;
