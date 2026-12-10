import { buscarClassificacaoFiscal } from "@/lib/agentes";
import { parametros, preVoo } from "@/lib/agentes-http";
import { controlar } from "@/lib/agentes-acesso";

/** GET /api/v1/classificacao?consulta=pizzaria (T65): NCM, NBS, cClassTrib e atividades do dicionário. */
export async function GET(request: Request) {
  const acesso = await controlar(request, "consulta", "classificacao");
  if ("resposta" in acesso) return acesso.resposta;
  return acesso.responder(buscarClassificacaoFiscal(parametros(request, ["consulta"])), "uma-hora");
}

export const OPTIONS = preVoo;
