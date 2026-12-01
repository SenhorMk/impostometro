/**
 * Link e código de acesso por e-mail (T13, correção de 01/12/2026).
 *
 * O problema: o login usa PKCE. O navegador que PEDE o link guarda uma chave secreta, e só
 * ele consegue trocar o link pela sessão. Quem pede no celular e clica no e-mail aberto no
 * computador volta "sem login", sem aviso. Foi o que aconteceu no primeiro teste real.
 *
 * A solução tem duas partes, que funcionam em qualquer aparelho:
 *  1. o e-mail leva um link com `token_hash` (modelo de e-mail em docs/login-email.md), que o
 *     site confirma com verifyOtp, sem precisar da chave guardada no outro navegador;
 *  2. o e-mail também mostra um código de 6 dígitos, que a pessoa digita na tela "Confira o
 *     seu e-mail", no aparelho em que pediu.
 * Links antigos (com `?code=`) continuam funcionando no mesmo navegador.
 *
 * Só funções puras aqui (testadas em link-acesso.test.ts).
 */

/** Tipos que o Supabase aceita no verifyOtp com token_hash. "email" vale para cadastro e para entrar. */
const TIPOS = ["email", "signup", "magiclink", "invite", "recovery", "email_change"] as const;
export type TipoLink = (typeof TIPOS)[number];

export type LinkNaUrl =
  | { tipo: "token_hash"; tokenHash: string; tipoOtp: TipoLink }
  | { tipo: "codigo" }
  | { tipo: "erro"; vencido: boolean }
  | null;

/** Lê o que o e-mail trouxe no endereço (busca e "#"). */
export function lerLinkDaUrl(busca: string, hash: string): LinkNaUrl {
  const p = new URLSearchParams(busca.replace(/^\?/, ""));
  new URLSearchParams(hash.replace(/^#/, "")).forEach((v, k) => p.set(k, v));
  if (p.get("error") || p.get("error_code")) {
    const codigo = p.get("error_code") ?? "";
    return { tipo: "erro", vencido: codigo === "otp_expired" || /expired|invalid/i.test(p.get("error_description") ?? "") };
  }
  const tokenHash = p.get("token_hash");
  if (tokenHash && /^[A-Za-z0-9_-]{8,200}$/.test(tokenHash)) {
    const t = p.get("type") ?? "email";
    return { tipo: "token_hash", tokenHash, tipoOtp: (TIPOS as readonly string[]).includes(t) ? (t as TipoLink) : "email" };
  }
  if (p.get("code")) return { tipo: "codigo" };
  return null;
}

/** Código digitado: só números, de 6 a 8 dígitos (o Supabase manda 6 por padrão). */
export function limparCodigo(texto: string): string | null {
  const s = texto.replace(/\D/g, "");
  return s.length >= 6 && s.length <= 8 ? s : null;
}

/**
 * Senha (01/12/2026, pedido do Mateus): mínimo de 8 caracteres, com letras e números.
 * O Supabase guarda só um código embaralhado (bcrypt); ninguém, nem nós, consegue ler a senha.
 * A mesma regra precisa estar no painel do Supabase (docs/login-email.md), porque é lá que vale de verdade.
 * Devolve o problema em português, ou null se a senha serve.
 */
export const SENHA_MINIMA = 8;
const SENHAS_FRACAS = new Set(["12345678", "123456789", "password", "senha123", "abc12345", "qwerty123", "11111111", "senha1234"]);

export function problemaDaSenha(senha: string, email = ""): string | null {
  if (senha.length < SENHA_MINIMA) return `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`;
  if (senha.length > 72) return "A senha pode ter no máximo 72 caracteres.";
  if (!/[A-Za-zÀ-ÿ]/.test(senha) || !/\d/.test(senha)) return "Use letras e números na senha.";
  if (SENHAS_FRACAS.has(senha.toLowerCase())) return "Essa senha é muito comum. Escolha outra.";
  const usuario = email.split("@")[0]?.toLowerCase();
  if (usuario && usuario.length >= 4 && senha.toLowerCase().includes(usuario)) return "Não use o seu e-mail na senha.";
  return null;
}

/**
 * Erro de e-mail e senha. Explica o caso mais comum de confusão (01/12/2026): conta criada pelo link
 * do e-mail não tem senha. Vale para qualquer e-mail, com ou sem conta, então não revela nada.
 */
export const ERRO_SENHA =
  "E-mail ou senha não conferem. Se você criou a conta pelo link do e-mail (ou pelo Google), ela ainda não tem senha: entre pelo link ou crie uma senha em \"Esqueci minha senha\".";

/**
 * Mensagens de login que NÃO contam se o e-mail tem conta (segurança): erro de senha,
 * conta inexistente e e-mail não confirmado viram a mesma frase.
 */
export function mensagemErroLogin(erro: { status?: number; code?: string; message?: string } | null): string | null {
  if (!erro) return null;
  if (erro.status === 429 || erro.code === "over_request_rate_limit" || erro.code === "over_email_send_rate_limit")
    return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
  if (erro.code === "weak_password") return "Essa senha é fraca. Use pelo menos 8 caracteres, com letras e números.";
  return ERRO_SENHA;
}
