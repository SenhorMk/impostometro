/**
 * Várias empresas por conta (T55): regras puras, sem banco (testadas em empresas.test.ts).
 *
 * Quem lê e grava no banco é empresas-navegador.ts. O isolamento entre contas é do banco
 * (RLS + chave estrangeira (empresa_id, usuario_id) em supabase/migrations/20261206120000_varias_empresas.sql);
 * aqui só organizamos o que a própria conta já pode ver.
 */
import type { Empresa } from "./contas.ts";

/** Teto técnico do banco (anti-abuso). O limite por plano é Decisão do T55 e ainda não existe. */
export const TETO_EMPRESAS = 50;

/** Tamanho máximo do apelido (o banco confere o mesmo). */
export const LIMITE_APELIDO = 60;

export type EmpresaSalva = Empresa & { id: string; apelido: string; criado_em: string };

/** Filtro do histórico: uma empresa (id), todas, ou os cálculos que não têm empresa. */
export type FiltroEmpresa = string | "todas" | "sem-empresa";

/** Confere e limpa o apelido. Devolve a mensagem de erro ou o apelido pronto. */
export function validarApelido(texto: string): { erro: string } | { apelido: string } {
  const apelido = texto.replace(/\s+/g, " ").trim();
  if (!apelido) return { erro: "Dê um nome curto para reconhecer a empresa (ex.: Padaria do João)." };
  if (apelido.length > LIMITE_APELIDO) return { erro: `Use até ${LIMITE_APELIDO} letras no nome.` };
  return { apelido };
}

/** Sugestão de apelido a partir da razão social (o que a pessoa já digitou). */
export function sugerirApelido(razaoSocial: string): string {
  return razaoSocial.replace(/\s+/g, " ").trim().slice(0, LIMITE_APELIDO);
}

/** CNPJ com pontos (11.222.333/0001-81). */
export function cnpjLegivel(cnpj: string): string {
  return /^\d{14}$/.test(cnpj) ? cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : cnpj;
}

/** Nome para mostrar na troca rápida e no histórico: apelido + CNPJ (quando há). */
export function rotuloEmpresa(e: Pick<EmpresaSalva, "apelido" | "cnpj">): string {
  return e.cnpj ? `${e.apelido} · ${cnpjLegivel(e.cnpj)}` : e.apelido;
}

/** Ordem da lista: por apelido, sem diferenciar maiúsculas e acentos. */
export function ordenarEmpresas<T extends Pick<EmpresaSalva, "apelido" | "criado_em">>(lista: T[]): T[] {
  return [...lista].sort((a, b) => a.apelido.localeCompare(b.apelido, "pt-BR", { sensitivity: "base" }) || a.criado_em.localeCompare(b.criado_em));
}

/**
 * Qual empresa fica ativa: a guardada neste navegador, se ainda existir na conta; senão a primeira.
 * Nunca devolve uma empresa que não está na lista (a lista vem do banco, já filtrada pela RLS).
 */
export function escolherAtiva(lista: Pick<EmpresaSalva, "id">[], guardada: string | null): string | null {
  if (guardada && lista.some((e) => e.id === guardada)) return guardada;
  return lista[0]?.id ?? null;
}

/**
 * Importação de XML (T55): para qual empresa da conta vão as notas.
 * Se o CNPJ do emitente das notas é de uma empresa cadastrada, é ela (evita guardar as notas do
 * cliente A no histórico do cliente B). Senão, a ativa.
 */
export function empresaDasNotas(lista: Pick<EmpresaSalva, "id" | "cnpj">[], emitente: string | null, ativa: string | null): string | null {
  const doc = emitente?.replace(/\D/g, "") ?? "";
  const dona = doc.length === 14 ? lista.find((e) => e.cnpj === doc) : undefined;
  return dona?.id ?? ativa;
}

/** Aviso quando a empresa escolhida tem CNPJ e as notas são de outro emitente. */
export function avisoEmitenteDiferente(escolhida: Pick<EmpresaSalva, "apelido" | "cnpj"> | null, emitente: string | null): string | null {
  const doc = emitente?.replace(/\D/g, "") ?? "";
  if (!escolhida?.cnpj || doc.length !== 14 || doc === escolhida.cnpj) return null;
  return `As notas são do CNPJ ${cnpjLegivel(doc)}, mas a empresa escolhida (${escolhida.apelido}) tem o CNPJ ${cnpjLegivel(escolhida.cnpj)}. Confira antes de guardar.`;
}

/** Aplica o filtro do histórico. */
export function filtrarPorEmpresa<T extends { empresa_id?: string | null }>(itens: T[], filtro: FiltroEmpresa): T[] {
  if (filtro === "todas") return itens;
  if (filtro === "sem-empresa") return itens.filter((c) => !c.empresa_id);
  return itens.filter((c) => c.empresa_id === filtro);
}

/** Pedaço seguro para nome de arquivo (planilha do histórico de uma empresa). */
export function trechoDeArquivo(texto: string): string {
  return (
    texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "empresa"
  );
}
