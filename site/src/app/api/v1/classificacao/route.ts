import { buscarClassificacaoFiscal } from "@/lib/agentes";
import { limitar, parametros, preVoo, responder } from "@/lib/agentes-http";

/** GET /api/v1/classificacao?consulta=pizzaria (T65): NCM, NBS, cClassTrib e atividades do dicionário. */
export function GET(request: Request) {
  const limite = limitar(request, "consulta");
  if (limite) return limite;
  return responder(buscarClassificacaoFiscal(parametros(request, ["consulta"])), "uma-hora");
}

export const OPTIONS = preVoo;
