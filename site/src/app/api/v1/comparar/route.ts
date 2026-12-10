import { compararCenarios } from "@/lib/agentes";
import { lerCorpo, preVoo } from "@/lib/agentes-http";
import { controlar } from "@/lib/agentes-acesso";

/** POST /api/v1/comparar (T65): de 2 a 5 cenários calculados e a diferença de cada um para o primeiro. */
export async function POST(request: Request) {
  const acesso = await controlar(request, "comparar", "comparar");
  if ("resposta" in acesso) return acesso.resposta;
  const lido = await lerCorpo(request, 16_384);
  if ("resposta" in lido) return lido.resposta;
  return acesso.responder(await compararCenarios(lido.corpo));
}

export const OPTIONS = preVoo;
