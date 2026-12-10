import { metodoNaoPermitido, opcoes, tratarMcp } from "@/lib/agentes-mcp";

/**
 * Servidor MCP público (T65): endereço para conectar o Calcula Reforma no Claude, no ChatGPT e
 * em outros agentes. Só leitura, sem login, sem dado pessoal. Como conectar: docs/api-e-mcp.md.
 */
export function POST(request: Request) {
  return tratarMcp(request);
}

export const GET = metodoNaoPermitido;
export const DELETE = metodoNaoPermitido;
export const OPTIONS = opcoes;
