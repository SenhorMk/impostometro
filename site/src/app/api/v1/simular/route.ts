import { simularTributos } from "@/lib/agentes";
import { lerCorpo, limitar, preVoo, responder } from "@/lib/agentes-http";

/**
 * POST /api/v1/simular (T65): CBS e IBS de uma venda, para sistemas e agentes.
 * Mesmo motor e mesmas regras da ferramenta MCP simular_tributos. Documentação: /api/v1/openapi.json
 */
export async function POST(request: Request) {
  const limite = limitar(request, "simular");
  if (limite) return limite;
  const lido = await lerCorpo(request, 4_096);
  if ("resposta" in lido) return lido.resposta;
  return responder(await simularTributos(lido.corpo));
}

export const OPTIONS = preVoo;
