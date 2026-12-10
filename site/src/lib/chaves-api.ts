/**
 * Chaves da API pública (T68): formato, geração e resumo (sha-256). Só funções puras
 * (testadas em chaves-api.test.ts). Quem grava e confere no banco é chaves-api-servidor.ts.
 *
 * Formato: "cr_" + 40 caracteres aleatórios (base64url, 240 bits). O começo ("cr_" + 6) é o
 * prefixo, que aparece na conta para a pessoa reconhecer a chave. O banco guarda só o sha-256.
 */

export const LIMITE_CHAVES_ATIVAS = 5;
const FORMATO = /^cr_[A-Za-z0-9_-]{40}$/;

export const chaveValida = (chave: string) => FORMATO.test(chave);
export const prefixoDaChave = (chave: string) => chave.slice(0, 9);

/** Gera uma chave nova (usa o gerador seguro do sistema). */
export function gerarChave(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(30));
  return `cr_${btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

/** sha-256 em hexadecimal: é o que vai para o banco. */
export async function resumoDaChave(chave: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(chave));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Chave mandada no pedido: cabeçalho "Authorization: Bearer cr_..." ou "X-Api-Key: cr_...".
 * null = sem chave (segue anônimo). "invalida" = mandou algo com cara de chave, mas fora do formato.
 */
export function chaveDoPedido(request: Request): string | null | "invalida" {
  const direta = request.headers.get("x-api-key")?.trim();
  const portador = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization")?.trim() ?? "")?.[1];
  const chave = direta || (portador?.startsWith("cr_") ? portador : null);
  if (!chave) return null;
  return chaveValida(chave) ? chave : "invalida";
}

export function validarNomeDaChave(nome: unknown): { nome: string } | { erro: string } {
  const n = typeof nome === "string" ? nome.replace(/\s+/g, " ").trim() : "";
  if (n.length < 1) return { erro: "Dê um nome para a chave (por exemplo, \"ERP da loja\")." };
  if (n.length > 60) return { erro: "Nome com no máximo 60 caracteres." };
  return { nome: n };
}

export type UsoDiario = { chave_id: string; dia: string; rota: string; pedidos: number; erros: number };

/** Soma do uso por chave e por rota, para a tela da conta. */
export function resumirUso(linhas: UsoDiario[]) {
  const porChave = new Map<string, { pedidos: number; erros: number; porRota: Record<string, number>; dias: Set<string> }>();
  for (const l of linhas) {
    const c = porChave.get(l.chave_id) ?? { pedidos: 0, erros: 0, porRota: {}, dias: new Set<string>() };
    c.pedidos += l.pedidos;
    c.erros += l.erros;
    c.porRota[l.rota] = (c.porRota[l.rota] ?? 0) + l.pedidos;
    c.dias.add(l.dia);
    porChave.set(l.chave_id, c);
  }
  return new Map([...porChave].map(([id, c]) => [id, { pedidos: c.pedidos, erros: c.erros, porRota: c.porRota, diasComUso: c.dias.size }]));
}

/** Pedidos por dia (últimos `dias`), somando todas as chaves, do mais antigo ao mais novo. */
export function usoPorDia(linhas: UsoDiario[], hoje: string, dias = 30): { dia: string; pedidos: number; erros: number }[] {
  const mapa = new Map<string, { pedidos: number; erros: number }>();
  for (const l of linhas) {
    const d = mapa.get(l.dia) ?? { pedidos: 0, erros: 0 };
    d.pedidos += l.pedidos;
    d.erros += l.erros;
    mapa.set(l.dia, d);
  }
  const fim = new Date(`${hoje}T12:00:00Z`);
  return Array.from({ length: dias }, (_, i) => {
    const d = new Date(fim.getTime() - (dias - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { dia: d, ...(mapa.get(d) ?? { pedidos: 0, erros: 0 }) };
  });
}
