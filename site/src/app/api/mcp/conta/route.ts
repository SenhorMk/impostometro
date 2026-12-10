import { CORS, metodoNaoPermitido, opcoes, origemAceita, tratarMcp } from "@/lib/agentes-mcp";
import { configDaConta } from "@/lib/agentes-conta-servidor";
import { autenticar, cabecalhoAutenticacao, tokenDoPedido } from "@/lib/agentes-oauth";
import { dentroDoLimite, ipDoPedido } from "@/lib/limite";

/**
 * Conector de IA COM LOGIN (T67): o assistente lê a conta de quem o autorizou (empresas, notas,
 * apuração do mês, pendências, planilha) e calcula XMLs enviados na conversa.
 * Login por OAuth 2.1 (Supabase do site); sem token válido, responde 401 com o endereço dos
 * metadados para o assistente abrir o login. Explicação: docs/api-e-mcp.md.
 */
export async function POST(request: Request) {
  if (!origemAceita(request.headers.get("origin"))) return Response.json({ error: "forbidden" }, { status: 403, headers: CORS });
  // Antes de perguntar ao Supabase, um limite por IP para ninguém usar o endereço para testar tokens.
  if (!dentroDoLimite(`mcp-conta:ip:${ipDoPedido(request)}`, 120)) {
    return Response.json({ error: "too_many_requests" }, { status: 429, headers: { ...CORS, "Retry-After": "60" } });
  }
  const auth = await autenticar(request);
  if (!auth.ok) {
    const temToken = tokenDoPedido(request) !== null;
    return Response.json(
      { error: auth.codigo === "indisponivel" ? "temporarily_unavailable" : auth.codigo, error_description: auth.mensagem },
      {
        status: auth.status,
        headers: {
          ...CORS,
          "Cache-Control": "no-store",
          ...(auth.status === 503 ? { "Retry-After": "30" } : { "WWW-Authenticate": cabecalhoAutenticacao(temToken ? auth : undefined) }),
        },
      },
    );
  }
  return tratarMcp(request, configDaConta(request, auth));
}

export const GET = metodoNaoPermitido;
export const DELETE = metodoNaoPermitido;
export const OPTIONS = opcoes;
