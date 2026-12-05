/**
 * T49 · Lista de espera sem conta: regras do SERVIDOR que não dependem do Next.
 * Testadas em lista-espera.test.ts. A rota é app/api/lista-espera/route.ts.
 *
 * Desenho (docs/lgpd.md, seção "Lista de espera"):
 * - Só o e-mail, normalizado, para UM aviso: quando a assinatura abrir. Base legal: consentimento
 *   (caixa marcada pela pessoa, nunca pré-marcada) CONFIRMADO POR E-MAIL (T54, decisão do Mateus em
 *   05/12/2026): a inscrição nasce pendente e só vale depois do clique no link do e-mail de confirmação.
 *   Pendente some em 2 dias; confirmada fica 6 meses contados da confirmação.
 * - Link de confirmação: token = id + validade (48 horas) + HMAC(segredo, id e validade), no FRAGMENTO
 *   (#t=...) e só usado depois do clique em "Confirmar" na página (pré-visualização do e-mail não confirma).
 * - O e-mail sai pelo Resend (lib/email-lista-espera.ts) DEPOIS da resposta (after() do Next), então o
 *   tempo de resposta não revela se o e-mail já estava confirmado.
 * - Turnstile conferido no Siteverify da Cloudflare ANTES de gravar (sucesso + hostname esperado).
 * - Limite de abuso compartilhado entre instâncias: tabela lista_espera_limite no Supabase, com
 *   chave = HMAC(segredo, dia + IP). O IP nunca vai ao banco e a chave muda todo dia.
 * - Saída sem conta, de dois jeitos: (a) link do aviso com token = id + HMAC(segredo, id) no FRAGMENTO
 *   do endereço (#t=..., nunca chega a servidor nem a log); (b) antes do aviso, formulário com o e-mail
 *   + CAPTCHA, resposta neutra (não diz se o e-mail estava na lista).
 * - Rotação do segredo: LISTA_ESPERA_SEGREDO assina; LISTA_ESPERA_SEGREDO_ANTERIOR (opcional) ainda é
 *   aceito para conferir links já enviados. Procedimento em docs/lgpd.md.
 * - Faltou TURNSTILE_SECRET_KEY, LISTA_ESPERA_SEGREDO, RESEND_API_KEY ou o Supabase do servidor? Formulário indisponível.
 *
 * Nada daqui escreve log com e-mail, token ou corpo do pedido.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { ipDoPedido } from "./limite.ts";

/** Versão do texto do aceite mostrado no formulário. Mudou o texto de ListaEspera.tsx? Suba aqui. */
export const VERSAO_ACEITE_LISTA = "2026-12-05";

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

/** Pedido de saída pelo formulário: só e-mail e CAPTCHA. */
export function validarPedidoSaida(corpo: unknown): { ok: true; email: string; token: string } | { ok: false; erro: "email" | "captcha" | "corpo" } {
  if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) return { ok: false, erro: "corpo" };
  const c = corpo as Record<string, unknown>;
  const email = normalizarEmail(c.email);
  if (!email) return { ok: false, erro: "email" };
  const token = typeof c.captcha === "string" ? c.captcha : "";
  if (!token || token.length > 2048) return { ok: false, erro: "captcha" };
  return { ok: true, email, token };
}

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

/**
 * O "endereço" que o limite conta. IPv4: o próprio IP. IPv6: só o prefixo /64, porque um mesmo
 * cliente costuma ter milhões de endereços no seu /64 e trocaria de endereço a cada tentativa.
 * IPv4 escrito como IPv6 (::ffff:1.2.3.4) volta a ser IPv4.
 */
export function ipParaLimite(ip: string): string {
  const limpo = ip.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  const mapeado = limpo.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapeado) return mapeado[1];
  if (!limpo.includes(":")) return limpo;
  const [cabeca, cauda = ""] = limpo.split("::");
  const a = cabeca ? cabeca.split(":") : [];
  const b = limpo.includes("::") ? (cauda ? cauda.split(":") : []) : [];
  const grupos = limpo.includes("::") ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  if (grupos.length !== 8 || !grupos.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return limpo; // formato estranho: conta como veio
  return `${grupos.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

/** Chave do limite: HMAC do IP (IPv6 no /64) com a data (UTC) do dia. Muda todo dia; o banco nunca vê o IP. */
export function chaveDeLimite(segredo: string, ip: string, agora: Date = new Date()): string {
  return hmac(segredo, `lista-espera:limite:${agora.toISOString().slice(0, 10)}:${ipParaLimite(ip)}`);
}

/**
 * IP para o limite. Na Vercel, x-forwarded-for e x-real-ip são escritos pela própria Vercel, que
 * descarta o que o visitante mandar (docs: vercel.com/docs/headers/request-headers), então dá para
 * confiar. Fora da Vercel (computador local, outro servidor) esses cabeçalhos são do visitante e
 * ele poderia trocar a cada pedido para fugir do limite: aí todos contam como "local".
 */
export function ipDoVisitante(request: Request, naVercel = Boolean(process.env.VERCEL)): string {
  return naVercel ? ipDoPedido(request) : "local";
}

/** Segredos que conferem links de saída: o atual e, durante uma troca, o anterior. */
export function segredosDeConferencia(atual: string | undefined, anterior: string | undefined): string[] {
  return [atual?.trim(), anterior?.trim()].filter(segredoValido);
}

const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Token de desinscrição de uma inscrição: "<id>.<hmac>". Vai no link do e-mail de aviso. */
export function tokenDesinscricao(segredo: string, id: string): string {
  return `${id}.${hmac(segredo, `lista-espera:sair:${id}`)}`;
}

/**
 * Devolve o id da inscrição se o token for autêntico com algum dos segredos; senão null.
 * Comparação em tempo constante. `segredos`: use segredosDeConferencia(atual, anterior).
 */
export function conferirTokenDesinscricao(segredos: string | string[], token: unknown): string | null {
  if (typeof token !== "string" || token.length > 120) return null;
  const [id, assinatura, ...resto] = token.split(".");
  if (resto.length || !id || !assinatura || !FORMATO_UUID.test(id) || !/^[0-9a-f]{64}$/.test(assinatura)) return null;
  const recebido = Buffer.from(assinatura, "hex");
  let valido = false;
  for (const segredo of Array.isArray(segredos) ? segredos : [segredos]) {
    const esperado = Buffer.from(hmac(segredo, `lista-espera:sair:${id}`), "hex");
    if (esperado.length === recebido.length && timingSafeEqual(esperado, recebido)) valido = true;
  }
  return valido ? id : null;
}

/**
 * Link completo de saída, para o e-mail de aviso (operação do Mateus, depois). O token vai no
 * fragmento (#t=...): o navegador não manda o fragmento ao servidor, então ele não aparece em
 * log de acesso da Vercel, em analytics nem no Referer.
 */
export function linkDesinscricao(segredo: string, id: string, site: URL): string {
  const url = new URL("/lista-espera/sair", site);
  url.hash = `t=${tokenDesinscricao(segredo, id)}`;
  return url.href;
}

/** Quanto tempo vale o link do e-mail de confirmação. A inscrição pendente some junto (2 dias no SQL). */
export const VALIDADE_CONFIRMACAO_HORAS = 48;

/**
 * Token do link de confirmação: "<id>.<validade em segundos Unix>.<hmac>". A validade vai dentro da
 * assinatura: mudar o número invalida o token. Propósito diferente do token de saída ("confirmar" x "sair"),
 * então um não serve no lugar do outro.
 */
export function tokenConfirmacao(segredo: string, id: string, agora: Date = new Date()): string {
  const expira = Math.floor(agora.getTime() / 1000) + VALIDADE_CONFIRMACAO_HORAS * 3600;
  return `${id}.${expira}.${hmac(segredo, `lista-espera:confirmar:${id}:${expira}`)}`;
}

/** Confere o token de confirmação (tempo constante). `segredos`: use segredosDeConferencia(atual, anterior). */
export function conferirTokenConfirmacao(
  segredos: string | string[],
  token: unknown,
  agora: Date = new Date(),
): { ok: true; id: string } | { ok: false; motivo: "invalido" | "vencido" } {
  if (typeof token !== "string" || token.length > 140) return { ok: false, motivo: "invalido" };
  const [id, expiraTexto, assinatura, ...resto] = token.split(".");
  if (resto.length || !id || !FORMATO_UUID.test(id) || !/^\d{10,11}$/.test(expiraTexto ?? "") || !/^[0-9a-f]{64}$/.test(assinatura ?? "")) {
    return { ok: false, motivo: "invalido" };
  }
  const recebido = Buffer.from(assinatura, "hex");
  let valido = false;
  for (const segredo of Array.isArray(segredos) ? segredos : [segredos]) {
    const esperado = Buffer.from(hmac(segredo, `lista-espera:confirmar:${id}:${expiraTexto}`), "hex");
    if (esperado.length === recebido.length && timingSafeEqual(esperado, recebido)) valido = true;
  }
  if (!valido) return { ok: false, motivo: "invalido" };
  if (Number(expiraTexto) * 1000 <= agora.getTime()) return { ok: false, motivo: "vencido" };
  return { ok: true, id };
}

/** Link do e-mail de confirmação. Token no fragmento, como no link de saída. */
export function linkConfirmacao(segredo: string, id: string, site: URL, agora: Date = new Date()): string {
  const url = new URL("/lista-espera/confirmar", site);
  url.hash = `t=${tokenConfirmacao(segredo, id, agora)}`;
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
  sucesso:
    "Falta só um passo: abra o seu e-mail e clique em \"Confirmar meu e-mail\". O link vale 48 horas. Não chegou em alguns minutos? Olhe o spam ou a aba Promoções. Se este e-mail já estava confirmado, nada muda e nenhum e-mail novo é enviado.",
  email: "Confira o e-mail: ele parece incompleto.",
  aceite: "Marque a caixa dizendo que quer receber o aviso.",
  versao: "O texto do formulário mudou. Recarregue a página e tente de novo.",
  captcha: "A verificação de segurança falhou ou expirou. Tente de novo.",
  corpo: "Pedido inválido. Recarregue a página e tente de novo.",
  limite: "Muitas tentativas seguidas. Espere uma hora e tente de novo.",
  limiteEnvio: "Muita gente se inscreveu hoje e o envio de e-mails de confirmação parou até amanhã. Tente de novo amanhã.",
  confirmada: "Pronto, e-mail confirmado. Você está na lista e vai receber um único aviso quando a assinatura abrir.",
  jaConfirmada: "Este e-mail já estava confirmado. Você está na lista e vai receber um único aviso quando a assinatura abrir.",
  confirmacaoVencida: "Este link de confirmação venceu (ele vale 48 horas). Inscreva-se de novo para receber um link novo.",
  confirmacaoInvalida: "Este link de confirmação não é válido, venceu ou o e-mail saiu da lista. Inscreva-se de novo para receber um link novo.",
  indisponivel: "A lista de espera está indisponível agora. A calculadora continua funcionando; tente mais tarde.",
  sairOk: "Pronto. Seu e-mail saiu da lista de espera e não vai receber o aviso.",
  sairInvalido: "Este link de saída não é válido ou o e-mail já saiu da lista.",
  sairPorEmail: "Pronto. Se este e-mail estava na lista, ele foi apagado agora e não vai receber o aviso.",
} as const;

// ----------------------------------------------------------------------------------------
// Fluxo completo da inscrição e da saída, com as dependências injetadas (testado sem rede e sem banco).

export type Resposta = {
  status: number;
  ok: boolean;
  mensagem: string;
  /** campo do formulário com o problema (para o foco e o aria-invalid) */
  campo?: "email" | "aceite";
  /** motivo para o registro de atividades (sem dado pessoal) */
  bloqueio?: string;
  /** texto para o log do servidor (sem dado pessoal) */
  aviso?: string;
};

type Rpc<A> = ((args: A) => Promise<{ data: unknown; error: { code?: string } | null }>) | null;

/** Resposta de public.lista_espera_inscrever (SQL 20261205120000). */
type ResultadoInscricao = { resultado: "enviar"; id: string } | { resultado: "nada" | "limite" | "limite_envio" };

function lerResultadoInscricao(data: unknown): ResultadoInscricao | null {
  if (!data || typeof data !== "object") return null;
  const r = data as { resultado?: unknown; id?: unknown };
  if (r.resultado === "enviar") return typeof r.id === "string" && FORMATO_UUID.test(r.id) ? { resultado: "enviar", id: r.id } : null;
  if (r.resultado === "nada" || r.resultado === "limite" || r.resultado === "limite_envio") return { resultado: r.resultado };
  return null;
}

export type DependenciasInscricao = {
  segredoCaptcha: string | undefined;
  segredo: string | undefined;
  /** RESEND_API_KEY: sem ela não dá para mandar o e-mail de confirmação */
  chaveEmail: string | undefined;
  /** chama public.lista_espera_inscrever; null = banco não configurado */
  inscrever: Rpc<{ p_email: string; p_versao: string; p_origem: OrigemLista; p_chave: string; p_maximo: number }>;
  /** chama public.lista_espera_envio_falhou (libera reenvio se o e-mail não saiu) */
  envioFalhou: Rpc<{ p_id: string }>;
  /** manda o e-mail de confirmação; true = o provedor aceitou */
  enviarConfirmacao: (dados: { email: string; id: string; linkConfirmar: string; linkSair: string }) => Promise<boolean>;
  conferir: (segredo: string, token: string) => Promise<ResultadoCaptcha>;
  site: URL;
  ip: string;
  agora?: Date;
};

export type RespostaInscricao = Resposta & {
  /** envio do e-mail, para rodar DEPOIS da resposta (after() na rota; await nos testes) */
  depois?: () => Promise<void>;
};

/** `corpo`: o JSON já lido (ou undefined se não deu para ler). */
export async function processarInscricao(corpo: unknown, d: DependenciasInscricao): Promise<RespostaInscricao> {
  const segredoCaptcha = d.segredoCaptcha?.trim();
  const segredo = d.segredo?.trim();
  if (!segredoCaptcha || !segredoValido(segredo) || !d.chaveEmail?.trim() || !d.inscrever || !d.envioFalhou) {
    return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "falta configuração no servidor" };
  }
  const validacao = validarPedido(corpo);
  if (!validacao.ok) {
    const campo = validacao.erro === "email" || validacao.erro === "aceite" ? validacao.erro : undefined;
    return { status: 400, ok: false, mensagem: MENSAGENS_LISTA[validacao.erro], campo };
  }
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
  const r = lerResultadoInscricao(data);
  if (!r) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "resposta inesperada do banco" };
  if (r.resultado === "limite") return { status: 429, ok: false, mensagem: MENSAGENS_LISTA.limite, bloqueio: "limite_lista_espera" };
  if (r.resultado === "limite_envio") return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.limiteEnvio, aviso: "teto diário de e-mails de confirmação" };

  // 'enviar' e 'nada' respondem igual e na mesma hora: ninguém descobre quem já está na lista.
  const sucesso: RespostaInscricao = { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sucesso };
  if (r.resultado !== "enviar") return sucesso;
  const { id } = r;
  const linkConfirmar = linkConfirmacao(segredo, id, d.site, d.agora);
  const linkSair = linkDesinscricao(segredo, id, d.site);
  const envioFalhou = d.envioFalhou;
  return {
    ...sucesso,
    depois: async () => {
      let enviado = false;
      try {
        enviado = await d.enviarConfirmacao({ email, id, linkConfirmar, linkSair });
      } catch {
        enviado = false;
      }
      if (!enviado) {
        console.warn("[lista-espera] e-mail de confirmação não saiu; reenvio liberado");
        await envioFalhou({ p_id: id }).catch(() => undefined);
      }
    },
  };
}

export type DependenciasConfirmacao = {
  segredo: string | undefined;
  segredoAnterior?: string | undefined;
  /** chama public.lista_espera_confirmar; null = banco não configurado */
  confirmar: Rpc<{ p_id: string }>;
  agora?: Date;
};

/** Clique em "Confirmar meu e-mail" na página /lista-espera/confirmar. */
export async function processarConfirmacao(corpo: unknown, d: DependenciasConfirmacao): Promise<Resposta> {
  if (!segredoValido(d.segredo?.trim()) || !d.confirmar) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "falta configuração no servidor" };
  const token = corpo && typeof corpo === "object" ? (corpo as { token?: unknown }).token : undefined;
  const conferido = conferirTokenConfirmacao(segredosDeConferencia(d.segredo, d.segredoAnterior), token, d.agora);
  if (!conferido.ok) {
    return conferido.motivo === "vencido"
      ? { status: 410, ok: false, mensagem: MENSAGENS_LISTA.confirmacaoVencida }
      : { status: 400, ok: false, mensagem: MENSAGENS_LISTA.confirmacaoInvalida };
  }
  const { data, error } = await d.confirmar({ p_id: conferido.id });
  if (error) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: `falha no banco (${error.code ?? "?"})` };
  if (data === "confirmada") return { status: 200, ok: true, mensagem: MENSAGENS_LISTA.confirmada };
  if (data === "ja_confirmada") return { status: 200, ok: true, mensagem: MENSAGENS_LISTA.jaConfirmada };
  if (data === "nao_encontrada") return { status: 404, ok: false, mensagem: MENSAGENS_LISTA.confirmacaoInvalida };
  return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "resposta inesperada do banco" };
}

export type DependenciasSaida = {
  segredo: string | undefined;
  /** LISTA_ESPERA_SEGREDO_ANTERIOR: aceito só para conferir links enviados antes de uma troca */
  segredoAnterior?: string | undefined;
  /** chama public.lista_espera_sair; null = banco não configurado */
  sair: Rpc<{ p_id: string }>;
};

/** Saída pelo link do aviso (token). */
export async function processarSaida(corpo: unknown, d: DependenciasSaida): Promise<Resposta> {
  if (!segredoValido(d.segredo?.trim()) || !d.sair) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "falta configuração no servidor" };
  const token = corpo && typeof corpo === "object" ? (corpo as { token?: unknown }).token : undefined;
  const id = conferirTokenDesinscricao(segredosDeConferencia(d.segredo, d.segredoAnterior), token);
  if (!id) return { status: 400, ok: false, mensagem: MENSAGENS_LISTA.sairInvalido };
  const { data, error } = await d.sair({ p_id: id });
  if (error) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: `falha no banco (${error.code ?? "?"})` };
  return data === true
    ? { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sairOk }
    : { status: 404, ok: false, mensagem: MENSAGENS_LISTA.sairInvalido };
}

export type DependenciasSaidaPorEmail = {
  segredoCaptcha: string | undefined;
  segredo: string | undefined;
  /** chama public.lista_espera_sair_email; null = banco não configurado */
  sairPorEmail: Rpc<{ p_email: string; p_chave: string; p_maximo: number }>;
  conferir: (segredo: string, token: string) => Promise<ResultadoCaptcha>;
  ip: string;
  agora?: Date;
};

/**
 * Saída sem conta e sem link (antes de receber o aviso): e-mail + CAPTCHA. A resposta é a mesma
 * esteja o e-mail na lista ou não. Risco aceito e documentado: quem souber o e-mail de alguém
 * consegue tirá-lo da lista (a pessoa perde um aviso e pode se inscrever de novo); CAPTCHA e os
 * mesmos limites seguram o abuso em massa.
 */
export async function processarSaidaPorEmail(corpo: unknown, d: DependenciasSaidaPorEmail): Promise<Resposta> {
  const segredoCaptcha = d.segredoCaptcha?.trim();
  const segredo = d.segredo?.trim();
  if (!segredoCaptcha || !segredoValido(segredo) || !d.sairPorEmail) {
    return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "falta configuração no servidor" };
  }
  const validacao = validarPedidoSaida(corpo);
  if (!validacao.ok) {
    return { status: 400, ok: false, mensagem: MENSAGENS_LISTA[validacao.erro], campo: validacao.erro === "email" ? "email" : undefined };
  }
  const captcha = await d.conferir(segredoCaptcha, validacao.token);
  if (captcha === "indisponivel") return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "Siteverify indisponível ou segredo recusado" };
  if (captcha === "recusado") return { status: 400, ok: false, mensagem: MENSAGENS_LISTA.captcha, bloqueio: "captcha_recusado" };
  const { data, error } = await d.sairPorEmail({ p_email: validacao.email, p_chave: chaveDeLimite(segredo, d.ip, d.agora), p_maximo: LIMITE_POR_HORA });
  if (error) return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: `falha no banco (${error.code ?? "?"})` };
  if (data === "limite") return { status: 429, ok: false, mensagem: MENSAGENS_LISTA.limite, bloqueio: "limite_lista_espera" };
  if (data !== "ok") return { status: 503, ok: false, mensagem: MENSAGENS_LISTA.indisponivel, aviso: "resposta inesperada do banco" };
  return { status: 200, ok: true, mensagem: MENSAGENS_LISTA.sairPorEmail };
}
