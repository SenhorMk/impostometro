/**
 * Peças comuns das rotas da API pública /api/v1 (T65): limite por IP, CORS e status HTTP.
 * Sem login, sem cookie e sem banco: nada de dado pessoal. O IP só serve para o limite de
 * pedidos e fica na memória da instância por um minuto (igual às outras rotas do site).
 */
import { CorpoInvalido, dentroDoLimite, ipDoPedido, lerJson } from "./limite.ts";

/** Pedidos por minuto por IP em cada grupo de rotas. */
export const LIMITES_API = { simular: 60, comparar: 20, consulta: 120 } as const;

export const CORS_API = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

export function preVoo(): Response {
  return new Response(null, { status: 204, headers: CORS_API });
}

/** null = pode seguir; senão, a resposta 429 pronta. */
export function limitar(request: Request, grupo: keyof typeof LIMITES_API): Response | null {
  if (dentroDoLimite(`api-v1:${grupo}:${ipDoPedido(request)}`, LIMITES_API[grupo])) return null;
  return Response.json(
    { ok: false, erro: { codigo: "MUITOS_PEDIDOS", mensagem: "Muitos pedidos seguidos. Espere um minuto e tente de novo." } },
    { status: 429, headers: { ...CORS_API, "Retry-After": "60", "Cache-Control": "no-store" } },
  );
}

/** ok: true → 200; ok: false → 400 (entrada inválida). */
export function responder(dados: unknown, cache: "nenhum" | "uma-hora" = "nenhum"): Response {
  const ok = Boolean(dados) && typeof dados === "object" && (dados as { ok?: unknown }).ok === true;
  return Response.json(dados, {
    status: ok ? 200 : 400,
    headers: {
      ...CORS_API,
      "Cache-Control": ok && cache === "uma-hora" ? "public, max-age=600, s-maxage=3600" : "no-store",
    },
  });
}

/** Lê o corpo JSON de um POST com teto de tamanho. Devolve a resposta de erro pronta se falhar. */
export async function lerCorpo(request: Request, maxBytes: number): Promise<{ corpo: unknown } | { resposta: Response }> {
  try {
    return { corpo: await lerJson(request, maxBytes) };
  } catch (e) {
    const status = e instanceof CorpoInvalido ? e.status : 400;
    return {
      resposta: Response.json(
        { ok: false, erro: { codigo: status === 413 ? "PEDIDO_GRANDE_DEMAIS" : "JSON_INVALIDO", mensagem: status === 413 ? "Pedido grande demais." : "O corpo precisa ser um JSON válido." } },
        { status, headers: { ...CORS_API, "Cache-Control": "no-store" } },
      ),
    };
  }
}

/** Transforma os parâmetros da URL num objeto (só os campos conhecidos). */
export function parametros(request: Request, campos: string[]): Record<string, string> {
  const busca = new URL(request.url).searchParams;
  const saida: Record<string, string> = {};
  for (const c of campos) {
    const v = busca.get(c);
    if (v !== null) saida[c] = v.slice(0, 200);
  }
  return saida;
}
