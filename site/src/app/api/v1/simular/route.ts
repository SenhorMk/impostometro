import { simularTributos } from "@/lib/agentes";
import { lerCorpo, preVoo } from "@/lib/agentes-http";
import { controlar } from "@/lib/agentes-acesso";

/**
 * POST /api/v1/simular (T65): CBS e IBS de uma venda, para sistemas e agentes.
 * Mesmo motor e mesmas regras da ferramenta MCP simular_tributos. Documentação: /api/v1/openapi.json
 */
export async function POST(request: Request) {
  const acesso = await controlar(request, "simular", "simular");
  if ("resposta" in acesso) return acesso.resposta;
  const lido = await lerCorpo(request, 4_096);
  if ("resposta" in lido) return lido.resposta;
  return acesso.responder(await simularTributos(lido.corpo));
}

export const OPTIONS = preVoo;
