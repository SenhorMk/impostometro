import { documentoOpenApi } from "@/lib/agentes-openapi";
import { CORS_API } from "@/lib/agentes-http";

/**
 * GET /api/v1/openapi.json (T65): descrição da API pública no padrão OpenAPI 3.1.
 * Não lê nada do pedido, então o Next gera o arquivo no build (estático, sem custo por acesso).
 */
export function GET() {
  return Response.json(documentoOpenApi(), {
    headers: { ...CORS_API, "Cache-Control": "public, max-age=3600" },
  });
}
