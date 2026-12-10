import { consultarAliquotas } from "@/lib/agentes";
import { parametros, preVoo } from "@/lib/agentes-http";
import { controlar } from "@/lib/agentes-acesso";

/** GET /api/v1/aliquotas?data=2027-01-15 (T65): alíquotas cheias vigentes, status e fontes. */
export async function GET(request: Request) {
  const acesso = await controlar(request, "consulta", "aliquotas");
  if ("resposta" in acesso) return acesso.resposta;
  return acesso.responder(consultarAliquotas(parametros(request, ["data"])), "uma-hora");
}

export const OPTIONS = preVoo;
