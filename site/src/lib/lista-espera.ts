/**
 * T49 · Lista de espera sem conta: regras do SERVIDOR que não dependem do Next.
 * Testadas em lista-espera.test.ts. A rota é app/api/lista-espera/route.ts.
 *
 * Desenho (docs/lgpd.md, seção "Lista de espera"):
 * - Só o e-mail, normalizado, para UM aviso: quando a assinatura abrir. Base legal: consentimento
 *   (caixa marcada pela pessoa, nunca pré-marcada). Guarda: 6 meses desde a inscrição (Mateus, 02/12/2026).
 * - Turnstile conferido no Siteverify da Cloudflare ANTES de gravar (sucesso + hostname esperado).
 * - Limite de abuso compartilhado entre instâncias: tabela lista_espera_limite no Supabase, com
 *   chave = HMAC(segredo, dia + IP). O IP nunca vai ao banco e a chave muda todo dia.
 * - Desinscrição sem login: token = id + HMAC(segredo, id). Não é guardado: o servidor recalcula.
 * - Faltou TURNSTILE_SECRET_KEY, LISTA_ESPERA_SEGREDO ou o Supabase do servidor? Formulário indisponível.
 *
 * Nada daqui escreve log com e-mail, token ou corpo do pedido.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** Versão do texto do aceite mostrado no formulário. Mudou o texto de ListaEspera.tsx? Suba aqui. */
export const VERSAO_ACEITE_LISTA = "2026-12-02";

/** Onde o formulário apareceu (só para saber qual chamada converte; nada pessoal). */
export const ORIGENS_LISTA = ["site", "planos", "resultado"] as const;
export type OrigemLista = (typeof ORIGENS_LISTA)[number];

/** Até 5 tentativas por hora por chave (IP do dia). Igual aos padrões da função no SQL 20261202120000. */
export const LIMITE_POR_HORA = 5;

/** Mesmo limite da coluna no banco (RFC 5321: 254 caracteres no endereço). */
const TAMANHO_MAXIMO_EMAIL = 254;
const FORMATO_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** E-mail normalizado (sem espaços nas pontas, minúsculo) ou null se inválido. */
export function normalizarEmail(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const email = bruto.trim().toLowerCase();
  if (email.length < 6 || email.length > TAMANHO_MAXIMO_EMAIL) return null;
  if (!FORMATO_EMAIL.test(email)) return null;
  const [local, dominio] = email.split("@");
  if (local.length > 64 || dominio.startsWith(".") || dominio.endsWith(".") || dominio.includes("..")) return null;
  return email;
}

export type PedidoLista = { email: string; origem: OrigemLista; token: string };
export type ErroPedido = "email" | "aceite" | "versao" | "captcha" | "corpo";

/** Confere o corpo do POST. O aceite tem de ser exatamente true e a versão, a atual. */
export function validarPedido(corpo: unknown): { ok: true; pedido: PedidoLista } | { ok: false; erro: ErroPedido } {
  if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) return { ok: false, erro: "corpo" };
  const c = corpo as Record<string, unknown>;
  const email = normalizarEmail(c.email);
  if (!email) return { ok: false, erro: "email" };
  if (c.aceite !== true) return { ok: false, erro: "aceite" };
  if (c.versao !== VERSAO_ACEITE_LISTA) return { ok: false, erro: "versao" };
  const token = typeof c.captcha === "string" ? c.captcha : "";
  if (!token || token.length > 2048) return { ok: false, erro: "captcha" };
  const origem = ORIGENS_LISTA.includes(c.origem as OrigemLista) ? (c.origem as OrigemLista) : "site";
  return { ok: true, pedido: { email, origem, token } };
}

/** O segredo do servidor serve? (32 caracteres ou mais.) */
export function segredoValido(segredo: string | undefined): segredo is string {
  return typeof segredo === "string" && segredo.length >= 32;
}

function hmac(segredo: string, texto: string): string {
  return createHmac("sha256", segredo).update(texto).digest("hex");
}

/** Chave do limite: HMAC do IP com a data (UTC) do dia. Muda todo dia; o banco nunca vê o IP. */
export function chaveDeLimite(segredo: string, ip: string, agora: Date = new Date()): string {
  return hmac(segredo, `lista-espera:limite:${agora.toISOString().slice(0, 10)}:${ip}`);
}

const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Token de desinscrição de uma inscrição: "<id>.<hmac>". Vai no link do e-mail de aviso. */
export function tokenDesinscricao(segredo: string, id: string): string {
  return `${id}.${hmac(segredo, `lista-espera:sair:${id}`)}`;
}

/** Devolve o id da inscrição se o token for autêntico; senão null. Comparação em tempo constante. */
export function conferirTokenDesinscricao(segredo: string, token: unknown): string | null {
  if (typeof token !== "string" || token.length > 120) return null;
  const [id, assinatura, ...resto] = token.split(".");
  if (resto.length || !id || !assinatura || !FORMATO_UUID.test(id) || !/^[0-9a-f]{64}$/.test(assinatura)) return null;
  const esperado = Buffer.from(hmac(segredo, `lista-espera:sair:${id}`), "hex");
  const recebido = Buffer.from(assinatura, "hex");
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido) ? id : null;
}

/** Link completo de desinscrição, para o e-mail de aviso (operação do Mateus, depois). */
export function linkDesinscricao(segredo: string, id: string, site: URL): string {
  const url = new URL("/lista-espera/sair", site);
  url.searchParams.set("t", tokenDesinscricao(segredo, id));
  return url.href;
}

export const URL_SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type ResultadoCaptcha = "ok" | "recusado" | "indisponivel";

/**
 * Confere o token do Turnstile no Siteverify. Só "ok" com success=true E hostname esperado.
 * Token inválido, expirado ou já usado = "recusado"; Cloudflare fora do ar ou resposta estranha = "indisponivel".
 * `hostnames` vazio = não confere o hostname (só fora de produção).
 */
export async function conferirCaptcha(
  segredo: string,
  token: string,
  opcoes: { ip?: string; hostnames: string[]; fetch?: typeof fetch; tempoMs?: number },
): Promise<ResultadoCaptcha> {
  const corpo = new URLSearchParams({ secret: segredo, response: token });
  if (opcoes.ip && opcoes.ip !== "local") corpo.set("remoteip", opcoes.ip);
  let resposta: Response;
  try {
    resposta = await (opcoes.fetch ?? fetch)(URL_SITEVERIFY, {
      method: "POST",
      body: corpo,
      signal: AbortSignal.timeout(opcoes.tempoMs ?? 5000),
    });
  } catch {
    return "indisponivel";
  }
  if (!resposta.ok) return "indisponivel";
  let json: unknown;
  try {
    json = await resposta.json();
  } catch {
    return "indisponivel";
  }
  if (!json || typeof json !== "object") return "indisponivel";
  const r = json as { success?: unknown; hostname?: unknown; "error-codes"?: unknown };
  if (r.success !== true) {
    const codigos = Array.isArray(r["error-codes"]) ? r["error-codes"] : [];
    // Erro do nosso lado (segredo errado) ou da Cloudflare não é culpa de quem preencheu.
    return codigos.some((c) => c === "missing-input-secret" || c === "invalid-input-secret" || c === "internal-error")
      ? "indisponivel"
      : "recusado";
  }
  if (opcoes.hostnames.length && !(typeof r.hostname === "string" && opcoes.hostnames.includes(r.hostname))) return "recusado";
  return "ok";
}

/** Textos das respostas (o formulário mostra o que vier em `mensagem`). */
export const MENSAGENS_LISTA = {
  sucesso: "Pronto. Se este e-mail ainda não estava na lista, ele entrou. Vamos mandar um único aviso quando a assinatura abrir.",
  email: "Confira o e-mail: ele parece incompleto.",
  aceite: "Marque a caixa dizendo que quer receber o aviso.",
  versao: "O texto do formulário mudou. Recarregue a página e tente de novo.",
  captcha: "A verificação de segurança falhou ou expirou. Tente de novo.",
  corpo: "Pedido inválido. Recarregue a página e tente de novo.",
  limite: "Muitas tentativas seguidas desta conexão. Espere uma hora e tente de novo.",
  indisponivel: "A lista de espera está indisponível agora. A calculadora continua funcionando; tente mais tarde.",
  sairOk: "Pronto. Seu e-mail saiu da lista de espera e não vai receber o aviso.",
  sairInvalido: "Este link de saída não é válido ou o e-mail já saiu da lista.",
} as const;

// ----------------------------------------------------------------------------------------
// Fluxo completo da inscrição e da saída, com as dependências injetadas (testado sem rede e sem banco).

export type Resposta = { status: number; ok: boolean; mensagem: string; bloqueio?: string; aviso?: string };

export type DependenciasInscricao = {
  segredoCaptcha: string | undefined;
  segredo: string | undefined;
  /** chama public.lista_espera_inscrever; null = banco não configurado */
  inscrever: ((args: { p_email: string; p_versao: string; p_origem: OrigemLista; p_chave: string; p_maximo: number }) => Promise<{ data: unknown; error: { code?: string } | null }>) | null;
  conferir: (segredo: string, token: string) => Promise<ResultadoCaptcha>;
  ip: string;
  agora?: Date;
};

/** `corpo`: o JSON já lido (ou undefined se não deu para ler). */
export async function processarInscricao(corpo: unknown, d: DependenciasInscricao): Promise<Resposta> {
  const segredoCaptcha = d.segredoCaptcha?.trim();
  const segredo = d.segredo?.trim();
  if (!segredoCaptcha || !segredoValido(segredo) || !d.inscrever) {
    return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "falta configuração no servidor" };
  }
  const validacao = validarPedido(corpo);
  if (!validacao.ok) return { status: 400, ok: false, mensagem: MENSAGENS_LISTA[validacao.erro] };
  const { email, origem, token } = validacao.pedido;

  const captcha = await d.conferir(segredoCaptcha, token);
  if (captcha === "indisponivel") return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "Siteverify indisponível ou segredo recusado" };
  if (captcha === "recusado") return { status: 400, ok: false, mensagem: MENSAGENS_LISTA.captcha, bloqueio: "captcha_recusado" };

  const { data, error } = await d.inscrever({
    p_email: email,
    p_versao: VERSAO_ACEITE_LISTA,
    p_origem: origem,
    p_chave: chaveDeLimite(segredo, d.ip, d.agora),
    p_maximo: LIMITE_POR_HORA,
  });
  if (error) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: `falha no banco (${error.code ?? "?"})` };
  if (data === "limite") return { status: 429, ok: false, mensagem: MENSAGENS_LISTA.limite, bloqueio: "limite_lista_espera" };
  if (data !== "nova" && data !== "existente") return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "resposta inesperada do banco" };
  // 'nova' e 'existente' respondem igual: ninguém descobre quem já está na lista.
  return { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sucesso };
}

export type DependenciasSaida = {
  segredo: string | undefined;
  /** chama public.lista_espera_sair; null = banco não configurado */
  sair: ((args: { p_id: string }) => Promise<{ data: unknown; error: { code?: string } | null }>) | null;
};

export async function processarSaida(corpo: unknown, d: DependenciasSaida): Promise<Resposta> {
  const segredo = d.segredo?.trim();
  if (!segredoValido(segredo) || !d.sair) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "falta configuração no servidor" };
  const token = corpo && typeof corpo === "object" ? (corpo as { token?: unknown }).token : undefined;
  const id = conferirTokenDesinscricao(segredo, token);
  if (!id) return { status: 400, ok: false, mensagem: MENSAGENS_LISTA.sairInvalido };
  const { data, error } = await d.sair({ p_id: id });
  if (error) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: `falha no banco (${error.code ?? "?"})` };
  return data === true
    ? { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sairOk }
    : { status: 404, ok: false, mensagem: MENSAGENS_LISTA.sairInvalido };
}
