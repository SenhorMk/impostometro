import { metadadosDoRecurso } from "@/lib/agentes-oauth";

/**
 * Metadados do recurso protegido (RFC 9728) do conector com login (T67). O assistente lê aqui
 * quem faz o login (o Supabase do site) antes de abrir a tela de autorização.
 */
export function GET() {
  return Response.json(metadadosDoRecurso(), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" },
  });
}
