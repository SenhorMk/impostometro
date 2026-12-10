import { compararCenarios } from "@/lib/agentes";
import { lerCorpo, limitar, preVoo, responder } from "@/lib/agentes-http";

/** POST /api/v1/comparar (T65): de 2 a 5 cenários calculados e a diferença de cada um para o primeiro. */
export async function POST(request: Request) {
  const limite = limitar(request, "comparar");
  if (limite) return limite;
  const lido = await lerCorpo(request, 16_384);
  if ("resposta" in lido) return lido.resposta;
  return responder(await compararCenarios(lido.corpo));
}

export const OPTIONS = preVoo;
