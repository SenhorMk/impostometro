/**
 * Servidor MCP público do Calcula Reforma (T65).
 *
 * MCP (Model Context Protocol) é o "idioma" padrão para agentes de IA (Claude, ChatGPT e outros)
 * descobrirem e usarem ferramentas de outros sistemas. Aqui ele roda dentro do próprio site, numa
 * rota da Vercel (POST /api/mcp), sem servidor novo e sem custo extra.
 *
 * Transporte: Streamable HTTP, SEM estado. Cada pedido é um POST com uma mensagem JSON-RPC e a
 * resposta volta inteira em JSON (nunca abrimos stream). Não há sessão, login nem banco.
 *
 * Duas gerações do protocolo no mesmo endereço ("dual-era", como a especificação permite):
 *  - moderna (2026-07-28): sem aperto de mão; cada pedido traz a versão em params._meta e nos
 *    cabeçalhos MCP-Protocol-Version, Mcp-Method e Mcp-Name, que conferimos contra o corpo.
 *    Atende server/discover, tools/list e tools/call.
 *  - legada (2025-03-26 a 2025-11-25): começa com initialize. Como não guardamos sessão, só
 *    respondemos o initialize e atendemos cada pedido seguinte do mesmo jeito.
 *
 * Especificação: https://modelcontextprotocol.io/specification/2026-07-28
 * Todas as ferramentas são só de leitura e não recebem dado pessoal.
 */
import { AVISO_NAO_OFICIAL, URL_PUBLICA, VERSAO_API } from "./agentes.ts";
import { FERRAMENTAS, type Ferramenta } from "./agentes-ferramentas.ts";
import { CorpoInvalido, dentroDoLimite, ipDoPedido, lerJson } from "./limite.ts";

export const VERSOES_MODERNAS = ["2026-07-28"];
export const VERSOES_LEGADAS = ["2025-11-25", "2025-06-18", "2025-03-26"];
export const VERSOES_SUPORTADAS = [...VERSOES_MODERNAS, ...VERSOES_LEGADAS];

/** Pedidos por minuto por IP (todas as mensagens juntas). Uma conversa usa poucos por pergunta. */
export const LIMITE_POR_MINUTO = 90;
/** Uma mensagem JSON-RPC nossa tem menos de 2 KB; 32 KB sobra com folga. */
export const TAMANHO_MAXIMO = 32_768;

export const INFO_SERVIDOR = {
  name: "calcula-reforma",
  title: "Calcula Reforma by mkautobots",
  version: VERSAO_API,
  websiteUrl: URL_PUBLICA,
};

export const INSTRUCOES =
  "Ferramentas para calcular a CBS e o IBS da reforma tributária brasileira (a partir de 2027) com a calculadora oficial que a Receita Federal publicou no GitHub. " +
  "Fluxo típico: buscar_classificacao_fiscal (se não souber o código do que é vendido) → simular_tributos (uma venda) ou comparar_cenarios. " +
  "Regras: (1) não calcule impostos por conta própria; use os números das ferramentas; " +
  "(2) conte ao usuário as premissas, o aviso de alíquota provisória e as limitações que vierem na resposta; " +
  "(3) cite a versão da calculadora e a fonte da alíquota (bloco transparencia); " +
  "(4) se faltar a cidade ou o que é vendido, pergunte ao usuário; " +
  "(5) item 'não calculado' não tem valor: explique o motivo, nunca estime. " +
  AVISO_NAO_OFICIAL;

/**
 * O que muda entre o conector público (/api/mcp) e o conector com login (/api/mcp/conta, T67):
 * a lista de ferramentas, as instruções, o limite de pedidos e o tamanho máximo da mensagem.
 */
export type FerramentaMcp = Omit<Ferramenta, "executar"> & {
  executar: (entrada: unknown) => unknown | Promise<unknown>;
  /** false = pode mudar algo na conta (o assistente pede confirmação à pessoa antes). Padrão: true. */
  somenteLeitura?: boolean;
};

export type ConfigMcp = {
  ferramentas: FerramentaMcp[];
  instrucoes: string;
  info: typeof INFO_SERVIDOR & { name: string; title: string };
  /** chave do limite de pedidos (IP no público, conta no privado) e quantos por minuto */
  limite: { chave: string; porMinuto: number };
  tamanhoMaximo: number;
  /** cache das listas: "public" (igual para todos) ou "private" (por conta) */
  cache: "public" | "private";
  /** chamado depois de cada tools/call (auditoria do conector com login) */
  aoChamar?: (nome: string, ok: boolean, dados: unknown) => void;
};

function configPublica(request: Request): ConfigMcp {
  return {
    ferramentas: FERRAMENTAS,
    instrucoes: INSTRUCOES,
    info: INFO_SERVIDOR,
    limite: { chave: `mcp:${ipDoPedido(request)}`, porMinuto: LIMITE_POR_MINUTO },
    tamanhoMaximo: TAMANHO_MAXIMO,
    cache: "public",
  };
}

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Retry-After",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id, Authorization",
  "Access-Control-Max-Age": "86400",
};

type Id = string | number | null;
type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => Boolean(v) && typeof v === "object" && !Array.isArray(v);

function json(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function falha(id: Id, code: number, message: string, status: number, data?: unknown): Response {
  return json({ jsonrpc: "2.0", id, error: { code, message, ...(data === undefined ? {} : { data }) } }, status);
}

/** Respostas para OPTIONS (pré-voo do navegador), GET e DELETE. */
export function opcoes(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

export function metodoNaoPermitido(): Response {
  // A geração moderna não tem GET (stream) nem DELETE (fim de sessão). Não guardamos sessão.
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Use POST. Este servidor MCP não tem stream por GET nem sessão." } }),
    { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS", "Content-Type": "application/json; charset=utf-8" } },
  );
}

/**
 * Proteção contra "DNS rebinding" pedida pela especificação. Como o servidor é público, sem login
 * e sem cookie, qualquer site HTTPS pode chamá-lo do navegador (inspetores de MCP, por exemplo).
 * Recusamos só Origin malformado ou HTTP fora do próprio computador.
 */
export function origemAceita(origem: string | null): boolean {
  if (!origem) return true;
  try {
    const u = new URL(origem);
    if (u.protocol === "https:") return true;
    return u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  } catch {
    return false;
  }
}

/** Cabeçalho Mcp-Name pode vir em base64 quando tem caractere fora do ASCII. */
function decodificarCabecalho(valor: string | null): string | null {
  if (valor === null) return null;
  const m = /^=\?base64\?(.*)\?=$/.exec(valor);
  if (!m) return valor;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)));
  } catch {
    return "\u0000invalido";
  }
}

function listaDeFerramentas(config: ConfigMcp) {
  return config.ferramentas.map((f) => {
    const leitura = f.somenteLeitura !== false;
    return {
      name: f.nome,
      title: f.titulo,
      description: f.descricao,
      inputSchema: f.esquema,
      annotations: { title: f.titulo, readOnlyHint: leitura, destructiveHint: false, idempotentHint: leitura, openWorldHint: false },
    };
  });
}

async function chamarFerramenta(params: Objeto, config: ConfigMcp) {
  const ferramenta = typeof params.name === "string" ? config.ferramentas.find((f) => f.nome === params.name) : undefined;
  if (!ferramenta) return null;
  const argumentos = params.arguments ?? {};
  let dados: unknown;
  try {
    dados = await ferramenta.executar(argumentos);
  } catch (e) {
    console.error("[mcp] falha na ferramenta", ferramenta.nome, e instanceof Error ? e.message : "erro");
    dados = { ok: false, erro: { codigo: "FALHA_TECNICA", mensagem: "A ferramenta falhou. Tente de novo em instantes." } };
  }
  const ok = ehObjeto(dados) && dados.ok === true;
  config.aoChamar?.(ferramenta.nome, ok, dados);
  return {
    content: [{ type: "text", text: JSON.stringify(dados, null, 2) }],
    structuredContent: dados,
    isError: !ok,
  };
}

/** Trata um POST no endereço do MCP. */
export async function tratarMcp(request: Request, configuracao?: ConfigMcp): Promise<Response> {
  const config = configuracao ?? configPublica(request);
  if (!origemAceita(request.headers.get("origin"))) {
    return falha(null, -32000, "Origem não permitida.", 403);
  }
  if (!dentroDoLimite(config.limite.chave, config.limite.porMinuto)) {
    const r = falha(null, -32000, "Muitos pedidos seguidos. Espere um minuto e tente de novo.", 429);
    r.headers.set("Retry-After", "60");
    return r;
  }

  let mensagem: unknown;
  try {
    mensagem = await lerJson(request, config.tamanhoMaximo);
  } catch (e) {
    if (e instanceof CorpoInvalido && e.status === 413) return falha(null, -32600, "Pedido grande demais.", 413);
    return falha(null, -32700, "JSON inválido.", 400);
  }
  if (Array.isArray(mensagem)) return falha(null, -32600, "Mande uma mensagem JSON-RPC por pedido (lotes não são aceitos).", 400);
  if (!ehObjeto(mensagem) || mensagem.jsonrpc !== "2.0" || typeof mensagem.method !== "string") {
    return falha(null, -32600, "Mensagem JSON-RPC 2.0 inválida.", 400);
  }

  const metodo = mensagem.method;
  const temId = "id" in mensagem && (typeof mensagem.id === "string" || typeof mensagem.id === "number");
  // Notificações (sem id) e respostas não pedem resposta: só confirmamos o recebimento.
  if (!temId) return new Response(null, { status: 202, headers: CORS });
  const id = mensagem.id as Id;
  const params = ehObjeto(mensagem.params) ? mensagem.params : {};
  const meta = ehObjeto(params._meta) ? params._meta : {};

  const versaoNoCorpo = typeof meta["io.modelcontextprotocol/protocolVersion"] === "string" ? (meta["io.modelcontextprotocol/protocolVersion"] as string) : null;
  const versaoNoCabecalho = request.headers.get("mcp-protocol-version");
  const moderna = versaoNoCorpo !== null || metodo === "server/discover";

  if (moderna) {
    const pedida = versaoNoCorpo ?? versaoNoCabecalho;
    if (!pedida || !VERSOES_MODERNAS.includes(pedida)) {
      return falha(id, -32022, "Unsupported protocol version", 400, { supported: VERSOES_SUPORTADAS, requested: pedida });
    }
    // Cabeçalhos espelham o corpo e precisam bater (proteção contra intermediários enganados).
    if (versaoNoCabecalho !== pedida) return falha(id, -32020, "Header mismatch: MCP-Protocol-Version ausente ou diferente do corpo.", 400);
    if (request.headers.get("mcp-method") !== metodo) return falha(id, -32020, "Header mismatch: Mcp-Method ausente ou diferente do corpo.", 400);
    if (metodo === "tools/call" && decodificarCabecalho(request.headers.get("mcp-name")) !== params.name) {
      return falha(id, -32020, "Header mismatch: Mcp-Name ausente ou diferente do corpo.", 400);
    }
  } else if (versaoNoCabecalho && !VERSOES_LEGADAS.includes(versaoNoCabecalho) && metodo !== "initialize") {
    return falha(id, -32600, `MCP-Protocol-Version não suportada. Suportadas: ${VERSOES_SUPORTADAS.join(", ")}.`, 400);
  }

  const extrasModernos = moderna ? { resultType: "complete", _meta: { "io.modelcontextprotocol/serverInfo": config.info } } : {};
  const ok = (result: Objeto) => json({ jsonrpc: "2.0", id, result: { ...result, ...extrasModernos } });

  switch (metodo) {
    case "initialize": {
      if (moderna) break;
      const pedida = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      return ok({
        protocolVersion: VERSOES_LEGADAS.includes(pedida) ? pedida : VERSOES_LEGADAS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: config.info,
        instructions: config.instrucoes,
      });
    }
    case "ping":
      if (moderna) break;
      return ok({});
    case "server/discover":
      return ok({
        supportedVersions: VERSOES_SUPORTADAS,
        capabilities: { tools: {} },
        instructions: config.instrucoes,
        ttlMs: 3_600_000,
        cacheScope: config.cache,
      });
    case "tools/list":
      return ok({ tools: listaDeFerramentas(config), ...(moderna ? { ttlMs: config.cache === "public" ? 3_600_000 : 300_000, cacheScope: config.cache } : {}) });
    case "tools/call": {
      const resultado = await chamarFerramenta(params, config);
      if (!resultado) {
        return falha(id, -32602, `Ferramenta desconhecida. Disponíveis: ${config.ferramentas.map((f) => f.nome).join(", ")}.`, moderna ? 400 : 200);
      }
      return ok(resultado);
    }
    // Não temos recursos nem prompts; respondemos listas vazias para clientes que perguntam mesmo assim.
    case "resources/list":
      return ok({ resources: [] });
    case "resources/templates/list":
      return ok({ resourceTemplates: [] });
    case "prompts/list":
      return ok({ prompts: [] });
  }
  return falha(id, -32601, `Método não encontrado: ${metodo}`, moderna ? 404 : 200);
}
