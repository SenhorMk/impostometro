"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type CartaoGuia = { id: string; titulo: string; resumo: string; tempo: string; conta: boolean; texto: string };
/** Artigo dos guias da reforma ou termo do glossário, que a busca também mostra. */
export type ItemExtra = { href: string; titulo: string; resumo: string; tipo: "Guia da reforma" | "Glossário"; texto: string };
export type ItemPergunta = { id: string; pergunta: string; resposta: string[]; link?: { href: string; rotulo: string } };

/** Tira acento e caixa: "Importação" acha "importacao". */
function normalizar(t: string): string {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Palavras que não ajudam a achar nada ("como", "meu", "de"...). */
const VAZIAS = new Set(
  "a o as os de da do das dos e em no na nos nas um uma uns umas para pra por com sem que como meu minha meus minhas eu voce se sou ser e ou mais muito qual quais quando onde porque por que ja isso esse essa este esta ao aos sobre fazer faco".split(" "),
);

/**
 * Mantém o que combina com pelo menos metade dos termos e ordena do mais parecido para o menos.
 * Termo no título vale 3 pontos; no resto do texto, 1.
 */
function filtrar<T>(itens: T[], titulo: (i: T) => string, corpo: (i: T) => string, termos: string[]): T[] {
  if (termos.length === 0) return itens;
  const minimo = Math.max(1, Math.ceil(termos.length / 2));
  return itens
    .map((item, ordem) => {
      const t = normalizar(titulo(item));
      const c = normalizar(corpo(item));
      let achados = 0;
      let nota = 0;
      for (const termo of termos) {
        const noTitulo = t.includes(termo);
        const noCorpo = c.includes(termo);
        if (noTitulo || noCorpo) achados++;
        nota += (noTitulo ? 3 : 0) + (noCorpo ? 1 : 0);
      }
      return { item, ordem, achados, nota };
    })
    .filter((x) => x.achados >= minimo)
    .sort((a, b) => b.nota - a.nota || a.ordem - b.ordem)
    .map((x) => x.item);
}

/**
 * T63: busca da central de ajuda. Filtra os guias e as perguntas aqui no navegador;
 * o que a pessoa digita não sai do aparelho e não é guardado.
 */
export function BuscaAjuda({
  guias,
  perguntas,
  extras,
  prontas,
}: {
  guias: CartaoGuia[];
  perguntas: ItemPergunta[];
  extras: ItemExtra[];
  prontas: string[];
}) {
  const [busca, setBusca] = useState("");
  const termos = useMemo(
    () => normalizar(busca).replace(/[^a-z0-9,% ]/g, " ").split(/\s+/).filter((t) => t.length > 1 && !VAZIAS.has(t)),
    [busca],
  );
  const guiasVistos = filtrar(guias, (g) => g.titulo, (g) => g.texto, termos);
  const perguntasVistas = filtrar(perguntas, (p) => p.pergunta, (p) => p.resposta.join(" "), termos);
  const extrasVistos = termos.length ? filtrar(extras, (e) => e.titulo, (e) => e.texto, termos).slice(0, 6) : [];
  const semConta = guiasVistos.filter((g) => !g.conta);
  const comConta = guiasVistos.filter((g) => g.conta);

  return (
    <>
      <div className="mt-10">
        <label htmlFor="busca-ajuda" className="rotulo">
          O que você quer fazer?
        </label>
        <input
          id="busca-ajuda"
          type="search"
          className="campo text-base"
          placeholder="Ex.: importar XML, senha, MEI, relatório"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          autoComplete="off"
        />
        <p className="mt-1.5 text-xs text-suave" role="status" aria-live="polite">
          {termos.length
            ? `${guiasVistos.length} ${guiasVistos.length === 1 ? "passo a passo" : "passos a passo"}, ${perguntasVistas.length} ${perguntasVistas.length === 1 ? "pergunta" : "perguntas"} e ${extrasVistos.length} ${extrasVistos.length === 1 ? "texto" : "textos"} sobre “${busca.trim()}”.`
            : "A busca acontece aqui no seu aparelho."}
        </p>
        <div className="mt-4">
          <p className="text-sm font-medium">Pesquisas comuns</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {prontas.map((p) => (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => setBusca(p)}
                  aria-pressed={busca === p}
                  className={`border px-3 py-1.5 text-sm transition ${
                    busca === p ? "border-tinta bg-tinta text-papel" : "border-borda bg-white text-tinta hover:border-tinta"
                  }`}
                >
                  {p}
                </button>
              </li>
            ))}
            {busca && (
              <li>
                <button type="button" onClick={() => setBusca("")} className="px-2 py-1.5 text-sm text-suave underline hover:text-tinta">
                  Limpar
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>

      {extrasVistos.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">Para entender o assunto</h2>
          <p className="mt-1 text-sm text-suave">Textos curtos do site, com as fontes oficiais.</p>
          <ul className="mt-4 divide-y divide-borda border-y border-borda">
            {extrasVistos.map((e) => (
              <li key={e.href}>
                <Link href={e.href} className="group block py-3">
                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-suave">{e.tipo}</span>
                  <span className="mt-0.5 block font-medium group-hover:underline">{e.titulo}</span>
                  <span className="mt-0.5 block text-sm leading-6 text-suave">{e.resumo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {semConta.length > 0 && <Grupo titulo="Sem cadastro" texto="Abra e use. Nada de login." guias={semConta} />}
      {comConta.length > 0 && (
        <Grupo titulo="Com a conta grátis" texto="Para guardar o histórico, separar por empresa e acompanhar mês a mês." guias={comConta} />
      )}
      {termos.length > 0 && guiasVistos.length === 0 && perguntasVistas.length === 0 && extrasVistos.length === 0 && (
        <p className="mt-8 border border-borda bg-white p-4 text-sm text-suave">
          Não achamos nada com “{busca.trim()}”. Tente outra palavra ou{" "}
          <a href="#feedback" className="font-medium text-marca-700 underline">
            pergunte pra gente
          </a>
          .
        </p>
      )}

      <section id="perguntas" aria-labelledby="perguntas-titulo" className="mt-16 scroll-mt-24 border-t border-tinta pt-10">
        <h2 id="perguntas-titulo" className="font-serif text-3xl font-semibold">Perguntas frequentes</h2>
        {perguntasVistas.length === 0 ? (
          <p className="mt-4 text-sm text-suave">Nenhuma pergunta com essa busca.</p>
        ) : (
          <div className="mt-6 divide-y divide-borda border-y border-borda">
            {perguntasVistas.map((p) => (
              <details key={p.id} id={p.id} className="group scroll-mt-24 py-4" open={termos.length > 0 && perguntasVistas.length <= 3}>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-medium">
                  {p.pergunta}
                  <span aria-hidden className="text-xl leading-none text-suave transition group-open:rotate-45">+</span>
                </summary>
                <div className="mt-3 max-w-3xl space-y-3 leading-7 text-suave">
                  {p.resposta.map((r) => (
                    <p key={r}>{r}</p>
                  ))}
                  {p.link && (
                    <p>
                      <Link href={p.link.href} className="font-medium text-marca-700 underline">
                        {p.link.rotulo}
                      </Link>
                    </p>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function Grupo({ titulo, texto, guias }: { titulo: string; texto: string; guias: CartaoGuia[] }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold">{titulo}</h2>
      <p className="mt-1 text-sm text-suave">{texto}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {guias.map((g) => (
          <li key={g.id} id={g.id} className="scroll-mt-24">
            <Link
              href={`/ajuda/${g.id}`}
              className="group flex h-full flex-col border border-tinta bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-tinta)]"
            >
              <span className="font-semibold leading-snug group-hover:underline">{g.titulo}</span>
              <span className="mt-1.5 flex-1 text-sm leading-6 text-suave">{g.resumo}</span>
              <span className="mt-3 font-mono text-xs uppercase tracking-[0.08em] text-suave">{g.tempo} · ver passo a passo →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
