"use client";

/**
 * Calculadora do crédito presumido de CBS sobre o estoque de 31/12/2026 (item 2 do relatório de vídeos, 17/12/2026).
 * A regra e os artigos ficam em lib/credito-estoque.ts. Tudo roda no navegador: nada é enviado nem guardado.
 */
import { useId, useState, type FormEvent } from "react";
import {
  creditoDoEstoque,
  EXCLUSOES,
  PERCENTUAL_CREDITO_ESTOQUE,
  quemTemDireito,
  type CreditoEstoque,
  type RegimeEm2026,
} from "@/lib/credito-estoque";
import { emReais, lerValor } from "@/lib/formato";

const REGIMES: { valor: RegimeEm2026; rotulo: string }[] = [
  { valor: "presumido", rotulo: "Lucro presumido" },
  { valor: "real", rotulo: "Lucro real" },
  { valor: "simples", rotulo: "Simples Nacional" },
  { valor: "mei", rotulo: "MEI" },
];

const reais = (c: number) => emReais(c / 100);

function numero(texto: string): number {
  const limpo = texto.replace(/[^\d,.-]/g, "");
  if (!limpo) return Number.NaN;
  // "200.000" é duzentos mil (ponto de milhar)
  return /^\d{1,3}(\.\d{3})+$/.test(limpo) ? Number(limpo.replace(/\./g, "")) : lerValor(limpo);
}

export function CalculadoraEstoque() {
  const id = useId();
  const [regime, setRegime] = useState<RegimeEm2026>("presumido");
  const [estoque, setEstoque] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<CreditoEstoque | null>(null);
  const direito = quemTemDireito(regime);

  const calcular = (e: FormEvent) => {
    e.preventDefault();
    const v = numero(estoque);
    if (!Number.isFinite(v) || v <= 0) {
      setErro("Informe o valor do estoque, por exemplo 200.000.");
      setResultado(null);
      return;
    }
    if (v > 10_000_000_000) {
      setErro("Valor muito alto para uma simulação.");
      setResultado(null);
      return;
    }
    setErro("");
    setResultado(creditoDoEstoque(v));
  };

  const parcela = resultado?.parcelasCentavos[0] ?? 0;
  const ultima = resultado?.parcelasCentavos[resultado.parcelasCentavos.length - 1] ?? 0;

  return (
    <section aria-labelledby={`${id}-titulo`} className="mt-8 rounded-2xl border border-borda bg-white p-5 sm:p-7">
      <p className="rotulo-secao">Conta rápida · os valores ficam só no seu aparelho</p>
      <h2 id={`${id}-titulo`} className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">Quanto o seu estoque vira de crédito de CBS?</h2>

      <form onSubmit={calcular} className="mt-5">
        <fieldset>
          <legend className="rotulo">1. Em 31/12/2026, sua empresa está em qual regime?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {REGIMES.map((r) => (
              <label
                key={r.valor}
                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2.5 text-sm transition ${
                  regime === r.valor ? "border-tinta ring-2 ring-marca-200" : "border-tinta/25 hover:border-tinta"
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-regime`}
                  value={r.valor}
                  checked={regime === r.valor}
                  onChange={() => {
                    setRegime(r.valor);
                    setResultado(null);
                  }}
                  className="size-4"
                />
                {r.rotulo}
              </label>
            ))}
          </div>
          <p className="mt-3 text-sm leading-6 text-suave">{direito.texto}</p>
        </fieldset>

        {direito.aplica && (
          <>
            <div className="mt-5">
              <label htmlFor={`${id}-estoque`} className="rotulo">
                2. Valor do estoque de 31/12/2026 que dá direito, pelo custo de compra
              </label>
              <input
                id={`${id}-estoque`}
                inputMode="decimal"
                className="campo max-w-60"
                value={estoque}
                onChange={(e) => setEstoque(e.target.value)}
                placeholder="200.000"
                aria-describedby={`${id}-exclusoes`}
              />
              <div id={`${id}-exclusoes`} className="mt-3 text-sm leading-6 text-suave">
                <p>Tire do valor:</p>
                <ul className="mt-1 list-disc pl-5">
                  {EXCLUSOES.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            </div>
            {erro && (
              <p role="alert" className="mt-3 text-sm text-red-800">
                {erro}
              </p>
            )}
            <button type="submit" className="botao-primario mt-5">
              Calcular o crédito
            </button>
          </>
        )}
      </form>

      {resultado && direito.aplica && (
        <div aria-live="polite" className="mt-6 rounded-md border border-tinta bg-marcatexto/40 p-4 sm:p-5">
          <p className="text-sm text-suave">Crédito presumido de CBS ({PERCENTUAL_CREDITO_ESTOQUE.toLocaleString("pt-BR")}% do estoque)</p>
          <p className="mt-1 font-serif text-3xl font-semibold">{reais(resultado.creditoCentavos)}</p>
          <p className="mt-2 leading-7">
            Usado em 12 parcelas mensais de {reais(parcela)}
            {ultima !== parcela ? ` (a última é de ${reais(ultima)}, para fechar o centavo)` : ""}, só para pagar CBS.
          </p>
          <ul className="mt-3 list-disc pl-5 text-sm leading-6 text-suave">
            <li>Conte o estoque na posição de 31/12/2026 e guarde a memória de cálculo por item.</li>
            <li>O crédito é informado uma vez, na EFD-Contribuições, até 30/06/2027.</li>
            <li>Não dá para pedir o dinheiro de volta nem usar em outro imposto. Prazo para usar: 5 anos.</li>
          </ul>
          <p className="mt-3 text-xs leading-5 text-suave">
            Conta da lei (LC 214/2025, art. 381, § 3º, I), feita por este site e não pela calculadora da Receita, que não tem esta regra. Confira o valor do estoque
            elegível com o seu contador antes de declarar.
          </p>
        </div>
      )}
    </section>
  );
}
