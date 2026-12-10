"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type CartaoGuia = { id: string; titulo: string; resumo: string; tempo: string; conta: boolean; texto: string };
export type ItemPergunta = { id: string; pergunta: string; resposta: string[]; link?: { href: string; rotulo: string } };

/** Tira acento e caixa: "Importação" acha "importacao". */
function normalizar(t: string): string {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function combina(texto: string, termos: string[]): boolean {
  const n = normalizar(texto);
  return termos.every((t) => n.includes(t));
}

/**
 * T63: busca da central de ajuda. Filtra os guias e as perguntas aqui no navegador;
 * o que a pessoa digita não sai do aparelho e não é guardado.
 */
export function BuscaAjuda({ guias, perguntas }: { guias: CartaoGuia[]; perguntas: ItemPergunta[] }) {
  const [busca, setBusca] = useState("");
  const termos = useMemo(() => normalizar(busca).split(/\s+/).filter((t) => t.length > 1), [busca]);
  const guiasVistos = termos.length ? guias.filter((g) => combina(g.texto, termos)) : guias;
  const perguntasVistas = termos.length ? perguntas.filter((p) => combina(`${p.pergunta} ${p.resposta.join(" ")}`, termos)) : perguntas;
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
            ? `${guiasVistos.length} ${guiasVistos.length === 1 ? "guia" : "guias"} e ${perguntasVistas.length} ${perguntasVistas.length === 1 ? "pergunta" : "perguntas"} com “${busca.trim()}”.`
            : "A busca acontece aqui no seu aparelho."}
        </p>
      </div>

      {semConta.length > 0 && <Grupo titulo="Sem cadastro" texto="Abra e use. Nada de login." guias={semConta} />}
      {comConta.length > 0 && (
        <Grupo titulo="Com a conta grátis" texto="Para guardar o histórico, separar por empresa e acompanhar mês a mês." guias={comConta} />
      )}
      {termos.length > 0 && guiasVistos.length === 0 && perguntasVistas.length === 0 && (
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
