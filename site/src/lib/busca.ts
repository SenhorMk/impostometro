import atividades from "../dados/atividades.json" with { type: "json" };

export type Atividade = (typeof atividades)[number];

/** Tira acentos e deixa minúsculo: "Pré-Escola" -> "pre-escola". */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/**
 * Singular simples de cada palavra em português, para singular e plural se acharem:
 * "serviços" -> "servico", "lençóis" -> "lencol", "ações" -> "acao". Palavras curtas ficam como estão.
 */
const PLURAIS: [string, string][] = [["oes", "ao"], ["aes", "ao"], ["ais", "al"], ["eis", "el"], ["ois", "ol"], ["res", "r"], ["zes", "z"], ["s", ""]];
export function singular(palavra: string): string {
  if (palavra.length < 4) return palavra;
  for (const [de, para] of PLURAIS) if (palavra.endsWith(de)) return palavra.slice(0, -de.length) + para;
  return palavra;
}

/** Texto inteiro com cada palavra no singular (para montar índices). */
export function noSingular(texto: string): string {
  return texto.replace(/[a-z0-9]+/g, singular);
}

/**
 * A palavra digitada aparece no texto. `textoSingular` é o mesmo texto já passado por noSingular,
 * para "lençol" achar "lençóis" e "serviços" achar "serviço".
 */
export function contem(texto: string, textoSingular: string, palavra: string): boolean {
  return texto.includes(palavra) || textoSingular.includes(singular(palavra));
}

/** Diferença de no máximo uma letra (trocada, faltando ou sobrando) entre duas palavras. */
export function umaLetraDeDiferenca(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/**
 * Corrige erro de digitação de uma letra usando um vocabulário (palavras de 5+ letras).
 * Devolve a consulta corrigida, ou null se nada mudou. Ex.: "servilo" -> "servico".
 */
export function corrigirDigitacao(consulta: string, vocabulario: ReadonlySet<string>): string | null {
  const palavras = normalizar(consulta).split(/\s+/).filter(Boolean);
  let mudou = false;
  const corrigidas = palavras.map((p) => {
    if (p.length < 5 || vocabulario.has(p)) return p;
    for (const v of vocabulario) {
      if (umaLetraDeDiferenca(p, v)) {
        mudou = true;
        return v;
      }
    }
    return p;
  });
  return mudou ? corrigidas.join(" ") : null;
}

const indice = atividades.map((a) => {
  const nome = normalizar(a.nome);
  const sinonimos = a.sinonimos.map(normalizar);
  const tudo = [nome, ...sinonimos].join(" | ");
  return { atividade: a, nome, sinonimos, tudo, tudoSingular: noSingular(tudo) };
});

/**
 * Busca "o que você vende?" (T10) no dicionário de atividades.
 * Pontua: começo do nome > palavra no nome > sinônimo. Todas as palavras digitadas precisam aparecer.
 */
export function buscarAtividades(consulta: string, limite = 6): Atividade[] {
  const achadas = buscarNoDicionario(consulta, limite);
  if (achadas.length > 0) return achadas;
  // Nada achado: tenta de novo corrigindo um erro de digitação ("servilo" -> "servico").
  const corrigida = corrigirDigitacao(consulta, VOCABULARIO);
  return corrigida ? buscarNoDicionario(corrigida, limite) : [];
}

function buscarNoDicionario(consulta: string, limite: number): Atividade[] {
  const q = normalizar(consulta);
  if (q.length < 2) return [];
  const palavras = q.split(/\s+/).filter(Boolean);

  return indice
    .map(({ atividade, nome, sinonimos, tudo, tudoSingular }) => {
      if (!palavras.every((p) => contem(tudo, tudoSingular, p))) return null;
      let pontos = 0;
      if (nome.startsWith(q)) pontos += 100;
      else if (nome.includes(q)) pontos += 60;
      if (sinonimos.some((s) => s.startsWith(q))) pontos += 40;
      else if (sinonimos.some((s) => s.includes(q))) pontos += 20;
      return { atividade, pontos: pontos || 10 };
    })
    .filter((x): x is { atividade: Atividade; pontos: number } => x !== null)
    .sort((a, b) => b.pontos - a.pontos || a.atividade.nome.localeCompare(b.atividade.nome))
    .slice(0, limite)
    .map((x) => x.atividade);
}

/** Palavras do dicionário (5+ letras), para corrigir erro de digitação. */
const VOCABULARIO: ReadonlySet<string> = new Set(
  indice.flatMap(({ nome, sinonimos }) => [nome, ...sinonimos].join(" ").split(/[^a-z0-9]+/).filter((p) => p.length >= 5)),
);

/** Parece um código CNAE (7 números, ex.: 8211-3/00)? CNAE é a atividade da empresa, não o que ela vende. */
export function pareceCnae(consulta: string): boolean {
  const q = consulta.trim();
  return /^[\d.\s/-]+$/.test(q) && q.replace(/\D/g, "").length === 7;
}

export function atividadePorId(id: string): Atividade | undefined {
  return atividades.find((a) => a.id === id);
}

export const SUGESTOES_INICIAIS = ["restaurante", "cabeleireiro", "contador", "pre-escola", "roupas", "dentista"]
  .map(atividadePorId)
  .filter((a): a is Atividade => Boolean(a));
