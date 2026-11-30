"use client";

/**
 * Comparação entre o resultado atual e uma revisão anterior da mesma análise (T36).
 * Só lê os dois resultados já calculados (src/lib/cenarios.ts): nada é recalculado.
 */
import { mudancasDoItem, type Comparacao } from "@/lib/cenarios";
import { emPercentual, emReais } from "@/lib/formato";
import { planilhaDaComparacao } from "@/lib/planilha";

const reais = (c: number) => emReais(c / 100);
const comSinal = (c: number) => (c > 0 ? `+${reais(c)}` : reais(c));
const MAX_ITENS = 50;

/** opcoes: nomes das revisões anteriores; escolhida: índice da que está sendo comparada. */
export function ComparacaoCenarios({
  comparacao: c,
  opcoes,
  escolhida,
  onEscolher,
}: {
  comparacao: Comparacao;
  opcoes: string[];
  escolhida: number;
  onEscolher: (indice: number) => void;
}) {
  const original = c.original;
  const atual = c.alternativo;

  return (
    <section className="rounded-2xl border border-borda bg-white p-5" aria-labelledby="comparacao-titulo">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="comparacao-titulo" className="text-lg font-semibold">
          O que mudou em relação a outra revisão
        </h2>
        {opcoes.length > 1 && (
          <label className="text-sm">
            Comparar com{" "}
            <select className="rounded-lg border border-borda px-2 py-1" value={escolhida} onChange={(e) => onEscolher(Number(e.target.value))}>
              {opcoes.map((nome, k) => (
                <option key={nome} value={k}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p className="mt-1 text-sm text-suave">
        {original.nome} (original, continua guardada como estava) × {atual.nome} (atual). Diferença = atual − original.
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-xs tabular-nums sm:text-sm">
          <thead>
            <tr className="text-left text-xs text-suave">
              <th className="py-1 pr-3 font-normal"></th>
              <th className="py-1 pr-2 text-right font-normal sm:pr-3">{original.nome}</th>
              <th className="py-1 pr-2 text-right font-normal sm:pr-3">{atual.nome}</th>
              <th className="py-1 text-right font-normal">Diferença</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            <Linha nome="CBS" a={c.original.totais.cbsCentavos} b={c.alternativo.totais.cbsCentavos} d={c.diferenca.cbsCentavos} />
            <Linha nome="IBS" a={c.original.totais.ibsCentavos} b={c.alternativo.totais.ibsCentavos} d={c.diferenca.ibsCentavos} />
            <Linha nome="CBS + IBS" a={c.original.totais.totalCentavos} b={c.alternativo.totais.totalCentavos} d={c.diferenca.totalCentavos} forte />
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm">
        {c.percentual === null ? (
          <span className="text-suave">{c.semPercentual}</span>
        ) : (
          <>
            Variação de CBS + IBS: <strong>{c.percentual > 0 ? "+" : ""}{emPercentual(c.percentual)}</strong>
          </>
        )}
      </p>

      {c.grupos.some((g) => g.grupo !== "sem_mudanca") && (
        <>
          <h3 className="mt-4 text-sm font-semibold">De onde vem a diferença</h3>
          <ul className="mt-1 space-y-0.5 text-sm">
            {c.grupos
              .filter((g) => g.grupo !== "sem_mudanca")
              .map((g) => (
                <li key={g.grupo} className="flex justify-between gap-3">
                  <span>
                    {g.nome} <span className="text-xs text-suave">({g.itens} {g.itens === 1 ? "item" : "itens"})</span>
                  </span>
                  <span className="whitespace-nowrap font-medium">{comSinal(g.diferencaCentavos)}</span>
                </li>
              ))}
          </ul>
        </>
      )}

      {(c.mudancasGerais.length > 0 || c.avisos.length > 0) && (
        <ul className="mt-3 space-y-1 text-xs">
          {c.mudancasGerais.map((m) => (
            <li key={m} className="text-suave">
              {m}
            </li>
          ))}
          {c.avisos.map((a) => (
            <li key={a} className="text-amber-900">
              {a}
            </li>
          ))}
        </ul>
      )}

      {c.itens.length > 0 ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">
            {c.itens.length === 1 ? "Ver o item que mudou" : `Ver os ${c.itens.length} itens que mudaram`}
          </summary>
          <ul className="mt-2 divide-y divide-borda">
            {c.itens.slice(0, MAX_ITENS).map((i) => (
              <li key={`${i.chave}-${i.item}`} className="flex justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block">
                    {i.documento}, item {i.item}. {i.descricao || "sem descrição"}
                  </span>
                  <span className="text-xs text-suave">{mudancasDoItem(i)}</span>
                </span>
                <span className="whitespace-nowrap text-right font-medium">{i.diferencaCentavos === null ? "não comparável" : comSinal(i.diferencaCentavos)}</span>
              </li>
            ))}
          </ul>
          {c.itens.length > MAX_ITENS && <p className="mt-1 text-xs text-suave">Mostrando {MAX_ITENS}. A planilha traz todos.</p>}
        </details>
      ) : (
        <p className="mt-3 text-sm text-suave">Nenhum item mudou de valor, de classificação ou de situação.</p>
      )}

      <button type="button" className="botao-secundario mt-4" onClick={() => baixar(c)}>
        Planilha da comparação (.csv)
      </button>
    </section>
  );
}

function Linha({ nome, a, b, d, forte }: { nome: string; a: number; b: number; d: number; forte?: boolean }) {
  return (
    <tr className={forte ? "font-semibold" : undefined}>
      <th className="py-1.5 pr-2 text-left font-normal sm:pr-3">{nome}</th>
      <td className="py-1.5 pr-2 text-right sm:pr-3">{reais(a)}</td>
      <td className="py-1.5 pr-2 text-right sm:pr-3">{reais(b)}</td>
      <td className="py-1.5 text-right">{comSinal(d)}</td>
    </tr>
  );
}

function baixar(c: Comparacao) {
  const blob = new Blob([planilhaDaComparacao(c)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `comparacao-${c.original.nome}-x-${c.alternativo.nome}.csv`.toLowerCase().replace(/[^a-z0-9.-]+/g, "-");
  a.click();
  URL.revokeObjectURL(url);
}
