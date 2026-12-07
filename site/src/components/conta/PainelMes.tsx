"use client";

/**
 * Painel do mês (T59): a CBS e o IBS das notas guardadas, organizados por mês.
 *
 * Só lê o histórico da própria conta (RLS) e soma o que a calculadora oficial devolveu na hora
 * de cada cálculo. Nada é recalculado, nada novo é guardado. As regras ficam em src/lib/painel.ts.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { VERSAO_TABELA } from "@/lib/aliquotas";
import { dataBR, emPercentual, emReais } from "@/lib/formato";
import { filtrarPorEmpresa } from "@/lib/empresas";
import { useEmpresas } from "@/lib/empresas-navegador";
import type { DetalheXml } from "@/lib/historico";
import { abrirVariosDoHistorico, listarHistorico } from "@/lib/historico-navegador";
import {
  calculosParaOPainel, coberturaDoMes, diferenca, notasDoPainel, planilhaDoMes, produtosDoMes, resumoPorMes,
  type CalculoComDetalhe, type Diferenca, type ResumoMes,
} from "@/lib/painel";
import { Bloco, TituloSecao, useConta } from "./PainelConta";

const reais = (centavos: number) => emReais(centavos / 100);
const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });
const mesCurto = (mes: string) => {
  const [a, m] = mes.split("-");
  return `${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(m) - 1]}/${a.slice(2)}`;
};

/** Cores do gráfico (conferidas no validador de paleta: daltonismo e contraste com o fundo). */
const COR_CBS = "#1a7a4c";
const COR_IBS = "#b8860b";

type Estado =
  | { fase: "lista" }
  | { fase: "lendo"; lidos: number; total: number }
  | { fase: "pronto"; lista: CalculoComDetalhe[]; manuais: number; escopo: string }
  | { fase: "erro" };

const PRODUTOS_NA_TELA = 10;

export function PainelMes() {
  const { usuario } = useConta();
  const empresas = useEmpresas(usuario.id);
  const [carregado, setEstado] = useState<Estado>({ fase: "lista" });
  const escopo = `${usuario.id}:${empresas.modo}:${empresas.ativa ?? ""}`;
  const estado: Estado = empresas.erro
    ? { fase: "erro" }
    : empresas.carregando || (carregado.fase === "pronto" && carregado.escopo !== escopo)
      ? { fase: "lista" }
      : carregado;
  const [escolhido, setEscolhido] = useState<string | null>(null);

  useEffect(() => {
    if (empresas.carregando || empresas.erro) return;
    let vivo = true;
    (async () => {
      try {
        const { itens, porEmpresa } = await listarHistorico();
        const visiveis = porEmpresa && empresas.modo === "varias"
          ? filtrarPorEmpresa(itens, empresas.ativa ?? "sem-empresa")
          : itens;
        const xml = calculosParaOPainel(visiveis);
        const manuais = visiveis.filter((c) => c.origem === "manual").length;
        if (!vivo) return;
        setEstado({ fase: "lendo", lidos: 0, total: xml.length });
        const detalhes = await abrirVariosDoHistorico(
          xml.map((c) => c.id),
          (lidos) => vivo && setEstado({ fase: "lendo", lidos, total: xml.length }),
        );
        if (!vivo) return;
        const lista = xml.map((calculo) => {
          const d = detalhes.get(calculo.id);
          return { calculo, detalhe: d && d.tipo === "xml" ? (d as DetalheXml) : null };
        });
        setEstado({ fase: "pronto", lista, manuais, escopo });
      } catch {
        if (vivo) setEstado({ fase: "erro" });
      }
    })();
    return () => {
      vivo = false;
    };
  }, [usuario.id, empresas.carregando, empresas.erro, empresas.modo, empresas.ativa, escopo]);

  const lista = estado.fase === "pronto" ? estado.lista : null;
  const painel = useMemo(() => (lista ? notasDoPainel(lista) : null), [lista]);
  const meses = useMemo(() => (painel ? resumoPorMes(painel.notas) : []), [painel]);
  const mesesComNota = meses.filter((m) => m.notas > 0);
  const mes = escolhido && meses.some((m) => m.mes === escolhido) ? escolhido : (mesesComNota.at(-1)?.mes ?? null);
  const indice = meses.findIndex((m) => m.mes === mes);
  const atual = indice >= 0 ? meses[indice] : null;
  const anterior = indice > 0 ? meses[indice - 1] : null;

  function baixar() {
    if (!painel || !mes) return;
    const url = URL.createObjectURL(new Blob([planilhaDoMes(painel.notas, mes)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `painel-${mes}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <TituloSecao titulo="Painel do mês">
        A CBS e o IBS das notas que você importou, somados por mês: quanto deu, como mudou de um mês para o outro,
        de onde vem o imposto e o que ficou de fora. Os números são os da calculadora oficial na hora de cada cálculo.
      </TituloSecao>

      {(estado.fase === "lista" || estado.fase === "lendo") && (
        <p className="border border-borda bg-white p-5 text-sm text-suave" role="status">
          {estado.fase === "lendo" && estado.total > 0
            ? `Lendo os cálculos guardados (${estado.lidos} de ${estado.total})…`
            : "Lendo o histórico…"}
        </p>
      )}

      {estado.fase === "erro" && (
        <p className="bg-red-50 p-4 text-sm text-red-800" role="alert">
          Não conseguimos ler o histórico agora. Recarregue a página.
        </p>
      )}

      {estado.fase === "pronto" && painel && !atual && (
        <Bloco titulo="Ainda não há notas para mostrar">
          <p className="mt-2 text-sm text-suave">
            O painel junta as notas que você importa em XML com a conta aberta. Importe as notas de um mês e volte aqui.
            {painel.semDetalhe.length > 0 &&
              ` Há ${painel.semDetalhe.length} importação(ões) guardadas só com os totais (lote grande demais): elas aparecem no histórico, mas não dá para separar por nota.`}
            {estado.manuais > 0 && " Simulações de uma venda não entram no painel: são testes de preço, não vendas."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/importar" className="botao-primario">
              Importar notas (XML)
            </Link>
            <Link href="/conta/historico" className="botao-secundario">
              Ver histórico
            </Link>
          </div>
          <p className="mt-3 text-sm text-suave">
            <Link href="/ajuda#painel" className="underline hover:text-tinta">
              Como usar o painel do mês
            </Link>
          </p>
        </Bloco>
      )}

      {painel && atual && mes && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="text-sm">
              <span className="rotulo-secao block">Mês das vendas</span>
              <select
                className="campo mt-1 min-w-52"
                value={mes}
                onChange={(e) => setEscolhido(e.target.value)}
              >
                {[...mesesComNota].reverse().map((m) => (
                  <option key={m.mes} value={m.mes}>
                    {m.rotulo} ({m.notas} {m.notas === 1 ? "nota" : "notas"})
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={baixar} className="botao-secundario px-4 py-2 text-sm">
              Baixar planilha do mês
            </button>
          </div>

          <Numeros atual={atual} anterior={anterior} />

          {atual.notasRascunho > 0 && (
            <p className="border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              {atual.notasRascunho} {atual.notasRascunho === 1 ? "nota usa" : "notas usam"} classificação sugerida pelo site e ainda
              não confirmada (rascunho). Confirme na importação para o número ficar firme.
            </p>
          )}

          <Bloco titulo="Mês a mês">
            <p className="mt-1 text-sm text-suave">
              CBS e IBS de cada mês, até 13 meses. Toque numa barra para abrir o mês. Em 2027 e 2028 o IBS é só de teste (0,1%), por isso
              a faixa dourada fica fininha.
            </p>
            <Grafico meses={meses} selecionado={mes} aoEscolher={(m) => setEscolhido(m)} />
          </Bloco>

          <Produtos notas={painel.notas} mes={mes} />

          <Cobertura lista={lista ?? []} painel={painel} mes={mes} manuais={estado.fase === "pronto" ? estado.manuais : 0} />

          <Bloco titulo="Como estes números foram feitos">
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-suave">
              <li>
                Cada valor é a soma do que a calculadora oficial da Receita Federal (licença MIT) devolveu para cada item, na hora
                do cálculo. O painel não recalcula nada.
              </li>
              <li>O mês é o da emissão da NF-e ou NFC-e e o da competência da NFS-e, não o dia em que você calculou.</li>
              <li>
                A mesma nota em mais de um cálculo entra uma vez: vale o cálculo mais recente (por exemplo, a revisão com as
                classificações confirmadas).
                {painel.substituidas > 0 && ` Neste painel, ${painel.substituidas} ${painel.substituidas === 1 ? "versão antiga ficou" : "versões antigas ficaram"} de fora por isso.`}
              </li>
              <li>A carga sobre as vendas é só (CBS + IBS) ÷ base dos itens calculados.</li>
              <li>
                Versão da calculadora: {atual.versoesMotor.join(", ")}. Tabela de alíquotas: {atual.versoesAliquotas.join(", ")}
                {atual.versoesAliquotas.some((v) => v !== VERSAO_TABELA) && ` (a tabela atual é ${VERSAO_TABELA}: recalcule para ver com a nova)`}.
              </li>
              <li>É uma simulação: não é a apuração oficial e não substitui as notas fiscais nem o contador.</li>
            </ul>
            <Link href="/conta/historico" className="mt-4 inline-block text-sm font-medium text-marca-700 underline hover:text-tinta">
              Abrir cada cálculo no histórico
            </Link>
          </Bloco>
        </>
      )}
    </div>
  );
}

function Variacao({ d, anterior }: { d: Diferenca; anterior: ResumoMes | null }) {
  if (!anterior) return <span>Sem mês anterior para comparar.</span>;
  if (d.centavos === 0) return <span>Igual a {anterior.rotulo}.</span>;
  const sobe = d.centavos > 0;
  return (
    <span>
      {sobe ? "▲" : "▼"} {reais(Math.abs(d.centavos))}
      {d.percentual !== null && ` (${sobe ? "+" : "−"}${emPercentual(Math.abs(d.percentual))})`} {sobe ? "a mais" : "a menos"} que{" "}
      {anterior.rotulo}
    </span>
  );
}

function Numeros({ atual, anterior }: { atual: ResumoMes; anterior: ResumoMes | null }) {
  const comp = (a: number, b: number | undefined) => diferenca(a, b ?? 0);
  return (
    <div className="grid grid-cols-2 gap-px border border-borda bg-borda lg:grid-cols-3">
      <div className="col-span-2 bg-white p-5 lg:col-span-1">
        <p className="rotulo-secao">CBS + IBS de {atual.rotulo}</p>
        <p className="mt-2 font-mono text-3xl font-semibold">{reais(atual.totalCentavos)}</p>
        <p className="mt-1 text-sm text-suave">
          <Variacao d={comp(atual.totalCentavos, anterior?.totalCentavos)} anterior={anterior} />
        </p>
      </div>
      <Quadro rotulo="CBS (federal)" valor={reais(atual.cbsCentavos)} cor={COR_CBS}>
        <Variacao d={comp(atual.cbsCentavos, anterior?.cbsCentavos)} anterior={anterior} />
      </Quadro>
      <Quadro rotulo="IBS (estado e cidade)" valor={reais(atual.ibsCentavos)} cor={COR_IBS}>
        <Variacao d={comp(atual.ibsCentavos, anterior?.ibsCentavos)} anterior={anterior} />
      </Quadro>
      <Quadro rotulo="Vendas calculadas (base)" valor={reais(atual.baseCentavos)}>
        <Variacao d={comp(atual.baseCentavos, anterior?.baseCentavos)} anterior={anterior} />
      </Quadro>
      <Quadro rotulo="Carga sobre as vendas" valor={atual.cargaPercentual === null ? "—" : emPercentual(atual.cargaPercentual)}>
        {anterior?.cargaPercentual != null && atual.cargaPercentual !== null
          ? `Em ${anterior.rotulo}: ${emPercentual(anterior.cargaPercentual)}.`
          : "CBS + IBS ÷ vendas calculadas."}
      </Quadro>
      <Quadro rotulo="Notas" valor={`${atual.notas}`} largo>
        {atual.itensCalculados} {atual.itensCalculados === 1 ? "item calculado" : "itens calculados"}
        {atual.itensNaoCalculados > 0 && `, ${atual.itensNaoCalculados} não ${atual.itensNaoCalculados === 1 ? "calculado" : "calculados"}`}.
        {anterior && ` ${anterior.notas} em ${anterior.rotulo}.`}
      </Quadro>
    </div>
  );
}

function Quadro({ rotulo, valor, cor, largo, children }: { rotulo: string; valor: string; cor?: string; largo?: boolean; children: React.ReactNode }) {
  return (
    <div className={`min-w-0 bg-white p-4 sm:p-5 ${largo ? "col-span-2 lg:col-span-1" : ""}`}>
      <p className="rotulo-secao flex items-center gap-2">
        {cor && <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: cor }} />}
        {rotulo}
      </p>
      <p className="mt-2 break-words font-mono text-lg font-semibold sm:text-xl">{valor}</p>
      <p className="mt-1 text-xs text-suave sm:text-sm">{children}</p>
    </div>
  );
}

/** Barras empilhadas (CBS embaixo, IBS em cima), uma por mês, com dica ao passar o dedo ou o mouse. */
function Grafico({ meses, selecionado, aoEscolher }: { meses: ResumoMes[]; selecionado: string; aoEscolher: (m: string) => void }) {
  const [sobre, setSobre] = useState<number | null>(null);
  const L = 640;
  const A = 200;
  const topo = 12;
  const baixo = 2;
  const esq = 0;
  const max = Math.max(1, ...meses.map((m) => m.totalCentavos));
  const passo = (L - esq * 2) / meses.length;
  const largura = Math.min(44, passo * 0.6);
  const y = (c: number) => ((A - topo - baixo) * c) / max;
  const dica = sobre !== null ? meses[sobre] : null;

  return (
    <div className="relative mt-4">
      <div className="mb-3 flex gap-4 text-xs text-suave" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm" style={{ background: COR_CBS }} />CBS</span>
        <span className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm" style={{ background: COR_IBS }} />IBS</span>
      </div>
      <svg viewBox={`0 0 ${L} ${A}`} className="w-full" role="img" aria-label="CBS e IBS por mês. Os mesmos números estão na tabela abaixo.">
        <line x1={esq} x2={L - esq} y1={A - baixo} y2={A - baixo} stroke="#d9d5ca" />
        {meses.map((m, i) => {
          const x = esq + passo * i + (passo - largura) / 2;
          const hc = y(m.cbsCentavos);
          const hi = y(m.ibsCentavos);
          const base = A - baixo;
          const ativo = m.mes === selecionado;
          return (
            <g key={m.mes}>
              {hc > 0 && <rect x={x} y={base - hc} width={largura} height={hc} fill={COR_CBS} opacity={ativo || sobre === i ? 1 : 0.55} />}
              {hi > 0 && (
                <rect x={x} y={base - hc - hi - (hc > 0 ? 2 : 0)} width={largura} height={hi} rx={2} fill={COR_IBS} opacity={ativo || sobre === i ? 1 : 0.55} />
              )}
              {/* área de toque maior que a barra */}
              <rect
                x={esq + passo * i}
                y={0}
                width={passo}
                height={A}
                fill="transparent"
                className={m.notas > 0 ? "cursor-pointer" : ""}
                onMouseEnter={() => setSobre(i)}
                onMouseLeave={() => setSobre(null)}
                onClick={() => m.notas > 0 && aoEscolher(m.mes)}
              />
            </g>
          );
        })}
      </svg>
      {/* nomes dos meses em HTML: ficam do mesmo tamanho no celular e no computador */}
      <div className="grid text-center text-[11px] leading-tight text-suave" style={{ gridTemplateColumns: `repeat(${meses.length}, minmax(0, 1fr))` }} aria-hidden>
        {meses.map((m) => (
          <span key={m.mes} className={`pt-1.5 ${m.mes === selecionado ? "font-bold text-tinta" : ""}`}>
            {mesCurto(m.mes)}
          </span>
        ))}
      </div>
      {dica && (
        <div
          className="pointer-events-none absolute top-8 z-10 w-52 border border-borda bg-white p-3 text-xs shadow-md"
          style={{ left: `clamp(0px, calc(${((esq + passo * (sobre! + 0.5)) / L) * 100}% - 6.5rem), calc(100% - 13rem))` }}
        >
          <p className="font-semibold">{dica.rotulo}</p>
          {dica.notas === 0 ? (
            <p className="mt-1 text-suave">Nenhuma nota guardada.</p>
          ) : (
            <dl className="mt-1 space-y-0.5">
              <div className="flex justify-between"><dt>CBS</dt><dd className="font-mono">{reais(dica.cbsCentavos)}</dd></div>
              <div className="flex justify-between"><dt>IBS</dt><dd className="font-mono">{reais(dica.ibsCentavos)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="font-mono">{reais(dica.totalCentavos)}</dd></div>
              <div className="flex justify-between text-suave"><dt>Notas</dt><dd>{dica.notas}</dd></div>
            </dl>
          )}
        </div>
      )}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-marca-700 underline">Ver em tabela</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-xs text-suave">
              <tr><th className="py-1 font-medium">Mês</th><th className="font-medium">Notas</th><th className="text-right font-medium">Base</th><th className="text-right font-medium">CBS</th><th className="text-right font-medium">IBS</th><th className="text-right font-medium">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-borda font-mono">
              {[...meses].reverse().map((m) => (
                <tr key={m.mes}>
                  <td className="py-1 font-sans">{m.rotulo}</td>
                  <td>{m.notas}</td>
                  <td className="text-right">{reais(m.baseCentavos)}</td>
                  <td className="text-right">{reais(m.cbsCentavos)}</td>
                  <td className="text-right">{reais(m.ibsCentavos)}</td>
                  <td className="text-right">{reais(m.totalCentavos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function Produtos({ notas, mes }: { notas: Parameters<typeof produtosDoMes>[0]; mes: string }) {
  const [todos, setTodos] = useState(false);
  const lista = produtosDoMes(notas, mes);
  const visiveis = todos ? lista : lista.slice(0, PRODUTOS_NA_TELA);
  return (
    <Bloco titulo="De onde vem o imposto">
      <p className="mt-1 text-sm text-suave">
        Cada produto ou serviço do mês, do que mais pesa para o que menos pesa. Mesmo produto = mesma descrição e mesmo NCM ou NBS.
      </p>
      <ul className="mt-4 divide-y divide-borda">
        {visiveis.map((p) => (
          <li key={`${p.descricao}|${p.ncm}`} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="min-w-0 flex-1 break-words font-medium">{p.descricao}</p>
              <p className="font-mono text-sm font-semibold">
                {p.itensNaoCalculados === p.itens ? "não calculado" : reais(p.totalCentavos)}
              </p>
            </div>
            <div className="mt-1.5 h-1.5 bg-fundo" aria-hidden>
              <div className="h-full" style={{ width: `${Math.max(0, Math.min(100, p.participacao ?? 0))}%`, background: COR_CBS }} />
            </div>
            <p className="mt-1.5 text-xs text-suave">
              {p.participacao !== null && `${emPercentual(p.participacao)} do mês · `}
              {p.itens} {p.itens === 1 ? "item" : "itens"} · vendas {reais(p.baseCentavos)} · CBS {reais(p.cbsCentavos)} · IBS {reais(p.ibsCentavos)}
              {p.ncm && ` · NCM/NBS ${p.ncm}`}
              {p.classificacoes.length > 0 && ` · classificação ${p.classificacoes.join(", ")}`}
              {p.itensNaoCalculados > 0 && ` · ${p.itensNaoCalculados} não ${p.itensNaoCalculados === 1 ? "calculado" : "calculados"}`}
            </p>
          </li>
        ))}
      </ul>
      {lista.length > PRODUTOS_NA_TELA && (
        <button type="button" onClick={() => setTodos(!todos)} className="mt-3 text-sm font-medium text-marca-700 underline hover:text-tinta">
          {todos ? "Mostrar só os 10 maiores" : `Mostrar todos os ${lista.length}`}
        </button>
      )}
    </Bloco>
  );
}

function Cobertura({
  lista, painel, mes, manuais,
}: { lista: CalculoComDetalhe[]; painel: ReturnType<typeof notasDoPainel>; mes: string; manuais: number }) {
  const c = coberturaDoMes(lista, painel, mes);
  const nada = c.itensNaoCalculados.length === 0 && c.porCalculo.length === 0 && c.semDetalhe.length === 0;
  return (
    <Bloco titulo="O que ficou de fora">
      {nada ? (
        <p className="mt-2 text-sm text-suave">
          Todas as {c.notas} notas deste mês entraram e todos os itens foram calculados. Confira se você importou todas as notas
          do mês: o painel só conhece as que você enviou.
        </p>
      ) : (
        <div className="mt-3 space-y-4 text-sm">
          {c.itensNaoCalculados.length > 0 && (
            <div>
              <p className="font-medium">
                Itens que a calculadora não calculou ({c.notasComItemNaoCalculado} {c.notasComItemNaoCalculado === 1 ? "nota" : "notas"}): não entram na soma.
              </p>
              <ul className="mt-1 list-disc pl-5 text-suave">
                {c.itensNaoCalculados.map((m) => (
                  <li key={m.motivo}>{m.quantidade} × {m.motivo}</li>
                ))}
              </ul>
            </div>
          )}
          {c.porCalculo.map((p) => (
            <div key={p.calculoId}>
              <p className="font-medium">Importação de {quando.format(new Date(p.calculadoEm))} ({p.titulo})</p>
              <ul className="mt-1 list-disc pl-5 text-suave">
                {p.fora.map((f) => (
                  <li key={f.nome}>
                    {f.nome}
                    {f.numeros.length > 0 && `: nº ${f.numeros.slice(0, 10).join(", ")}${f.numeros.length > 10 ? "…" : ""}`}
                  </li>
                ))}
                {p.pendencias.map((x) => (
                  <li key={x.explicacao}>{x.quantidade} × {x.explicacao}</li>
                ))}
                {p.lacunas.map((l) => (
                  <li key={`${l.modelo}-${l.serie}`}>
                    {l.modelo} série {l.serie}: {l.faltando} {l.faltando === 1 ? "número faltando" : "números faltando"} na sequência
                    {l.exemplos.length > 0 && ` (ex.: ${l.exemplos.join(", ")})`}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {c.semDetalhe.length > 0 && (
            <p className="text-suave">
              {c.semDetalhe.length} {c.semDetalhe.length === 1 ? "importação foi guardada" : "importações foram guardadas"} só com os totais
              (lote grande demais) e não {c.semDetalhe.length === 1 ? "entra" : "entram"} aqui:{" "}
              {c.semDetalhe.map((s) => `${s.titulo}, CBS + IBS ${reais(s.cbs_centavos + s.ibs_centavos)}`).join("; ")}. Veja no histórico.
            </p>
          )}
        </div>
      )}
      {manuais > 0 && (
        <p className="mt-3 text-xs text-suave">Simulações de uma venda feitas à mão não entram no painel: são testes de preço, não vendas.</p>
      )}
      <p className="mt-3 text-xs text-suave">Datas das notas: {c.notas > 0 ? `de ${dataBR(primeiraData(painel, mes))} a ${dataBR(ultimaData(painel, mes))}` : "—"}.</p>
    </Bloco>
  );
}

const datasDoMes = (p: ReturnType<typeof notasDoPainel>, mes: string) => p.notas.filter((n) => n.mes === mes).map((n) => n.data).sort();
const primeiraData = (p: ReturnType<typeof notasDoPainel>, mes: string) => datasDoMes(p, mes)[0];
const ultimaData = (p: ReturnType<typeof notasDoPainel>, mes: string) => datasDoMes(p, mes).at(-1)!;
