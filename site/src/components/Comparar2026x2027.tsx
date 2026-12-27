"use client";

/**
 * "2026 x 2027": PIS/Cofins de hoje contra CBS e IBS de 2027 (item 8 do relatório de vídeos, 17/12/2026).
 *
 * - 2027: a CBS e o IBS da venda e da compra vêm da calculadora (porte da Receita) por /api/calcular.
 * - 2026: o PIS/Cofins é conta da lei, feita em lib/comparar-2026-2027.ts (a calculadora da Receita não tem PIS/Cofins).
 * Nada é guardado: os valores só vão para a calculadora, como na simulação da página inicial.
 */
import Link from "next/link";
import { useId, useMemo, useState, type FormEvent } from "react";
import atividades from "@/dados/atividades.json";
import { INICIO_COBRANCA } from "@/lib/calendario";
import { comparar, PIS_COFINS, type Comparacao, type Regime } from "@/lib/comparar-2026-2027";
import { emPercentual, emReais, lerValor } from "@/lib/formato";
import type { PedidoCalculo, ResultadoCalculo } from "@/lib/tipos";

/** Cidade fixa: a CBS não muda com a cidade, e o IBS de 2027 é o mesmo 0,1% em todo o país. */
const LOCAL = { municipio: 3550308, uf: "SP", cidade: "São Paulo (SP)" } as const;
/** Compra usada para o crédito de 2027: item com alíquota cheia (cClassTrib 000001), como uma mercadoria comum. */
const COMPRA_PADRAO = atividades.find((a) => a.id === "roupas")!;

const reais = (c: number) => emReais(c / 100);
const comSinal = (c: number) => (c > 0 ? `+${reais(c)}` : reais(c));

function numero(texto: string): number {
  const limpo = texto.replace(/[^\d,.-]/g, "");
  if (!limpo) return 0;
  return /^\d{1,3}(\.\d{3})+$/.test(limpo) ? Number(limpo.replace(/\./g, "")) : lerValor(limpo);
}

async function calcular(pedido: PedidoCalculo): Promise<ResultadoCalculo> {
  try {
    const r = await fetch("/api/calcular", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pedido) });
    return (await r.json()) as ResultadoCalculo;
  } catch {
    return { ok: false, estado: "FORA_DO_AR", mensagem: "Não conseguimos falar com a calculadora. Tente de novo em instantes." };
  }
}

type Pronto = { comparacao: Comparacao; venda: Extract<ResultadoCalculo, { ok: true }>; atividade: string; cliente: "pf" | "empresa"; regime: Regime };

export function Comparar2026x2027() {
  const id = useId();
  const opcoes = useMemo(() => [...atividades].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), []);
  const [regime, setRegime] = useState<Regime>("presumido");
  const [atividade, setAtividade] = useState("consultoria-empresarial");
  const [vendas, setVendas] = useState("");
  const [compras, setCompras] = useState("");
  const [comprasCredito2026, setComprasCredito2026] = useState("");
  const [cliente, setCliente] = useState<"pf" | "empresa">("pf");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState<Pronto | null>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const v = numero(vendas);
    const c = numero(compras);
    const c26 = comprasCredito2026.trim() === "" ? c : numero(comprasCredito2026);
    if (!Number.isFinite(v) || v <= 0) return setErro("Informe quanto a empresa vende por mês, por exemplo 10.000.");
    if (![c, c26].every((x) => Number.isFinite(x) && x >= 0)) return setErro("Confira o valor das compras.");
    if (v > 1_000_000_000 || c > 1_000_000_000) return setErro("Valor muito alto para uma simulação.");
    const a = atividades.find((x) => x.id === atividade);
    if (!a) return setErro("Escolha o que a empresa vende.");
    setErro("");
    setCarregando(true);
    setPronto(null);
    const base = { municipio: LOCAL.municipio, uf: LOCAL.uf, data: INICIO_COBRANCA };
    const [rv, rc] = await Promise.all([
      calcular({ tipo: a.tipo as "ncm" | "nbs", codigo: a.codigo, cClassTrib: a.cClassTrib, valor: v, ...base }),
      c > 0
        ? calcular({ tipo: COMPRA_PADRAO.tipo as "ncm", codigo: COMPRA_PADRAO.codigo, cClassTrib: COMPRA_PADRAO.cClassTrib, valor: c, ...base })
        : Promise.resolve(null),
    ]);
    setCarregando(false);
    if (!rv.ok) return setErro(`A calculadora não calculou a venda (não calculado): ${rv.mensagem}`);
    if (rc && !rc.ok) return setErro(`A calculadora não calculou a compra (não calculado): ${rc.mensagem}`);
    const comparacao = comparar(regime, v, c26, {
      cbsVenda: rv.cbs.valor,
      ibsVenda: rv.ibsTotal,
      cbsCompra: rc?.ok ? rc.cbs.valor : undefined,
      ibsCompra: rc?.ok ? rc.ibsTotal : undefined,
    });
    setPronto({ comparacao, venda: rv, atividade: a.nome, cliente, regime });
  };

  return (
    <section aria-labelledby={`${id}-titulo`} className="mt-8 rounded-2xl border border-borda bg-white p-5 sm:p-7">
      <p className="rotulo-secao">Simulação · 2027 pela calculadora oficial</p>
      <h2 id={`${id}-titulo`} className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">Quanto muda do PIS/Cofins de 2026 para a CBS de 2027?</h2>

      <form onSubmit={enviar} className="mt-5 grid gap-5">
        <fieldset>
          <legend className="rotulo">1. Regime da empresa</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(PIS_COFINS) as Regime[]).map((r) => (
              <label
                key={r}
                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2.5 text-sm transition ${
                  regime === r ? "border-tinta ring-2 ring-marca-200" : "border-tinta/25 hover:border-tinta"
                }`}
              >
                <input type="radio" name={`${id}-regime`} checked={regime === r} onChange={() => setRegime(r)} className="size-4" />
                {PIS_COFINS[r].nome}
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-suave">Simples Nacional e MEI ficam de fora: a guia deles (DAS) continua e este site não calcula o DAS.</p>
        </fieldset>

        <div>
          <label htmlFor={`${id}-atividade`} className="rotulo">2. O que a empresa vende</label>
          <select id={`${id}-atividade`} className="campo max-w-md" value={atividade} onChange={(e) => setAtividade(e.target.value)}>
            {opcoes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-vendas`} className="rotulo">3. Vendas do mês, sem ICMS e ISS</label>
            <input id={`${id}-vendas`} inputMode="decimal" className="campo" value={vendas} onChange={(e) => setVendas(e.target.value)} placeholder="10.000" />
          </div>
          <div>
            <label htmlFor={`${id}-compras`} className="rotulo">4. Compras do mês com nota (para revenda, insumos, serviços, energia...)</label>
            <input id={`${id}-compras`} inputMode="decimal" className="campo" value={compras} onChange={(e) => setCompras(e.target.value)} placeholder="0" />
          </div>
        </div>

        {regime === "real" && (
          <div>
            <label htmlFor={`${id}-compras26`} className="rotulo">5. Dessas compras, quanto dava crédito de PIS/Cofins em 2026?</label>
            <input
              id={`${id}-compras26`}
              inputMode="decimal"
              className="campo max-w-60"
              value={comprasCredito2026}
              onChange={(e) => setComprasCredito2026(e.target.value)}
              placeholder="igual ao item 4"
            />
            <p className="mt-1 text-sm text-suave">Em branco, usamos o mesmo valor do item 4.</p>
          </div>
        )}

        <fieldset>
          <legend className="rotulo">{regime === "real" ? "6" : "5"}. Quem compra de você, na maior parte?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(
              [
                ["pf", "Pessoa física (consumidor)"],
                ["empresa", "Empresa"],
              ] as const
            ).map(([v, rotulo]) => (
              <label
                key={v}
                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2.5 text-sm transition ${
                  cliente === v ? "border-tinta ring-2 ring-marca-200" : "border-tinta/25 hover:border-tinta"
                }`}
              >
                <input type="radio" name={`${id}-cliente`} checked={cliente === v} onChange={() => setCliente(v)} className="size-4" />
                {rotulo}
              </label>
            ))}
          </div>
        </fieldset>

        {erro && (
          <p role="alert" className="text-sm text-red-800">
            {erro}
          </p>
        )}
        <div>
          <button type="submit" className="botao-primario" disabled={carregando}>
            {carregando ? "Calculando..." : "Comparar 2026 e 2027"}
          </button>
        </div>
      </form>

      {pronto && <ResultadoComparacao {...pronto} />}
    </section>
  );
}

function ResultadoComparacao({ comparacao: c, venda, atividade, cliente, regime }: Pronto) {
  const d = c.diferencaCentavos;
  const linhas: [string, string, string, string?, string?][] = [
    ["Imposto sobre as vendas", reais(c.em2026.debitoCentavos), reais(c.em2027.cbsDebitoCentavos), `PIS/Cofins ${emPercentual(c.em2026.percentual)}`, `CBS ${emPercentual(venda.cbs.aliquotaEfetiva)}`],
    ["Crédito das compras", regime === "presumido" ? "não tem" : `− ${reais(c.em2026.creditoCentavos)}`, `− ${reais(c.em2027.cbsCreditoCentavos)}`],
    ["IBS de 2027 (fase de teste)", "não existe", reais(c.em2027.ibsAPagarCentavos)],
    ["A pagar no mês", reais(c.em2026.aPagarCentavos), reais(c.em2027.totalCentavos)],
  ];
  return (
    <div aria-live="polite" className="mt-6 rounded-md border border-tinta p-4 sm:p-5">
      <p className="text-sm text-suave">{atividade}</p>
      <p className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
        {d === 0 ? "Fica igual" : d > 0 ? <>Em 2027: <span className="marcatexto">{comSinal(d)}</span> por mês</> : <>Em 2027: <span className="marcatexto">{reais(-d)} a menos</span> por mês</>}
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-borda">
              <th className="py-2 pr-3 font-medium" />
              <th className="py-2 pr-3 font-medium">2026</th>
              <th className="py-2 font-medium">2027</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map(([rotulo, a, b, notaA, notaB], i) => (
              <tr key={rotulo} className={`border-b border-borda/60 align-top ${i === linhas.length - 1 ? "font-semibold" : ""}`}>
                <th scope="row" className="py-2 pr-3 font-normal">{rotulo}</th>
                <td className="whitespace-nowrap py-2 pr-3">
                  {a}
                  {notaA && <span className="block text-xs text-suave">{notaA}</span>}
                </td>
                <td className="whitespace-nowrap py-2">
                  {b}
                  {notaB && <span className="block text-xs text-suave">{notaB}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 leading-7">
        {cliente === "pf"
          ? "Seu cliente é consumidor: ele não tem como descontar a CBS. Se você repassar o imposto, o preço final sobe para ele; se não repassar, a diferença sai da sua margem."
          : "Seu cliente é empresa: se ela estiver no regime regular, desconta a CBS que você cobrou, e o repasse pesa pouco para ela. Se ela for do Simples ou MEI, não desconta tudo."}
      </p>
      <ul className="mt-3 list-disc pl-5 text-xs leading-5 text-suave">
        <li>
          2027: CBS e IBS da venda e da compra calculados pela calculadora oficial ({venda.versaoMotor}, tabela {venda.versaoTabelaMotor}), alíquotas de 2027 (
          {venda.periodoAliquotas.norma ?? "tabela do site"}, versão {venda.versaoTabelaAliquotas}), em {LOCAL.cidade}. {venda.cbs.reducao > 0 ? `Redução de ${venda.cbs.reducao.toLocaleString("pt-BR")}% na alíquota${venda.fundamentacao ? ` (${venda.fundamentacao})` : ""}.` : "Sem redução: alíquota cheia."}
        </li>
        <li>Suposição: as compras de 2027 vêm de fornecedores do regime regular, com nota e alíquota cheia. Compra de Simples, MEI ou com redução dá crédito menor.</li>
        <li>
          2026: conta deste site pelas alíquotas gerais da lei (presumido 0,65% + 3%; real 1,65% + 7,6%), não pela calculadora da Receita. Produtos monofásicos, alíquota
          zero e outros casos especiais não entram.
        </li>
        <li>ICMS, ISS, Imposto de Renda e INSS continuam iguais em 2027 e ficam fora da comparação. É uma estimativa para conversar com o contador.</li>
      </ul>
      <Link href="/#calculadora" className="mt-3 inline-block text-sm underline underline-offset-4 hover:text-marca-700">
        Ver a memória de cálculo de uma venda na calculadora
      </Link>
    </div>
  );
}
