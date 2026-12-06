"use client";

/**
 * Teste "Preciso de CNPJ em 2027?" (06/12/2026). As regras ficam em lib/cnpj-pessoa-fisica.ts.
 * Tudo roda no navegador: as respostas não são enviadas nem guardadas.
 */
import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { precisoDeCnpj, type Atividade, type Resposta } from "@/lib/cnpj-pessoa-fisica";
import { lerValor } from "@/lib/formato";

const OPCOES: { valor: Atividade; rotulo: string; detalhe: string }[] = [
  { valor: "autonomo", rotulo: "Presto serviço ou vendo por conta própria", detalhe: "Autônomo, profissional liberal, freelancer, sem CNPJ" },
  { valor: "aplicativo", rotulo: "Sou motorista ou entregador de aplicativo", detalhe: "Uber, 99, iFood e parecidos" },
  { valor: "aluguel", rotulo: "Alugo imóveis", detalhe: "Casas, apartamentos, salas ou terrenos no meu nome" },
  { valor: "venda-imoveis", rotulo: "Vendi imóveis", detalhe: "Imóveis comprados ou construídos por mim" },
  { valor: "produtor-rural", rotulo: "Sou produtor rural pessoa física", detalhe: "Planto ou crio no meu CPF" },
  { valor: "mei", rotulo: "Já sou MEI", detalhe: "Tenho CNPJ de microempreendedor individual" },
  { valor: "empresa", rotulo: "Já tenho empresa", detalhe: "CNPJ de ME, EPP, Ltda. ou outra" },
  { valor: "sem-atividade", rotulo: "Só tenho salário, aposentadoria ou investimentos", detalhe: "Não vendo nem presto serviço por conta própria" },
];

const ESTILO: Record<Resposta["situacao"], string> = {
  entra: "border-tinta bg-marcatexto/40",
  "nao-entra": "border-marca-700 bg-white",
  "perto-do-limite": "border-tinta bg-white",
  "ja-tem-cnpj": "border-marca-700 bg-white",
  "falta-resposta": "border-red-800 bg-white",
};

const numero = (texto: string): number | undefined => {
  const limpo = texto.replace(/[^\d,.-]/g, "");
  if (!limpo) return undefined;
  // "60.000" é sessenta mil (ponto de milhar), não sessenta. lerValor trata "60.000,00" e "1234.56".
  const v = /^\d{1,3}(\.\d{3})+$/.test(limpo) ? Number(limpo.replace(/\./g, "")) : lerValor(limpo);
  return Number.isFinite(v) ? v : Number.NaN;
};

export function TesteCnpj() {
  const id = useId();
  const [atividade, setAtividade] = useState<Atividade | null>(null);
  const [receita, setReceita] = useState("");
  const [receitaCorrente, setReceitaCorrente] = useState("");
  const [imoveis, setImoveis] = useState("");
  const [construidos, setConstruidos] = useState("");
  const [imoveisAno, setImoveisAno] = useState("");
  const [construidosAno, setConstruidosAno] = useState("");
  const [optou, setOptou] = useState(false);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const caixa = useRef<HTMLDivElement>(null);

  const escolher = (a: Atividade) => {
    setAtividade(a);
    setResposta(null);
  };

  const responder = (e: FormEvent) => {
    e.preventDefault();
    if (!atividade) return;
    const r = precisoDeCnpj({
      atividade,
      receitaAno: numero(receita),
      receitaAnoCorrente: numero(receitaCorrente),
      imoveis: numero(imoveis),
      imoveisConstruidos: numero(construidos),
      imoveisAnoCorrente: numero(imoveisAno),
      imoveisConstruidosAnoCorrente: numero(construidosAno),
      optouRegimeRegular: optou,
    });
    setResposta(r);
    requestAnimationFrame(() => caixa.current?.focus());
  };

  const pedeReceita = atividade === "autonomo" || atividade === "aplicativo" || atividade === "produtor-rural" || atividade === "aluguel";
  const rotuloReceita =
    atividade === "aluguel"
      ? "Quanto você recebeu de aluguel no ano passado, somando todos os imóveis?"
      : atividade === "aplicativo"
        ? "Quanto você recebe por ano dos aplicativos (valor bruto, antes dos custos)?"
        : atividade === "produtor-rural"
          ? "Quanto a produção rende por ano (receita bruta)?"
          : "Quanto você recebe por ano, somando todos os clientes?";

  return (
    <section aria-labelledby={`${id}-titulo`} className="mt-8 rounded-2xl border border-borda bg-white p-5 sm:p-7">
      <p className="rotulo-secao">Teste rápido · as respostas ficam só no seu aparelho</p>
      <h2 id={`${id}-titulo`} className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">Preciso de CNPJ em 2027?</h2>

      <form onSubmit={responder} className="mt-5">
        <fieldset>
          <legend className="rotulo">1. Como você ganha dinheiro?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {OPCOES.map((o) => (
              <label
                key={o.valor}
                className={`flex cursor-pointer items-start gap-3 rounded-md border px-3.5 py-3 text-sm leading-snug transition ${
                  atividade === o.valor ? "border-tinta ring-2 ring-marca-200" : "border-tinta/25 hover:border-tinta"
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-atividade`}
                  value={o.valor}
                  checked={atividade === o.valor}
                  onChange={() => escolher(o.valor)}
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>
                  <span className="block font-medium text-tinta">{o.rotulo}</span>
                  <span className="block text-suave">{o.detalhe}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {atividade && (atividade === "aluguel" || atividade === "venda-imoveis") && (
          <div className="mt-5">
            <label htmlFor={`${id}-imoveis`} className="rotulo">
              2. {atividade === "aluguel" ? "Quantos imóveis diferentes você alugou no ano passado?" : "No ano passado, quantos imóveis você vendeu que tinha comprado havia menos de 5 anos?"}
            </label>
            <input id={`${id}-imoveis`} inputMode="numeric" className="campo max-w-40" value={imoveis} onChange={(e) => setImoveis(e.target.value)} placeholder="0" />
          </div>
        )}

        {atividade === "venda-imoveis" && (
          <div className="mt-4">
            <label htmlFor={`${id}-construidos`} className="rotulo">E no ano passado, quantos imóveis construídos por você nos 5 anos anteriores você vendeu?</label>
            <input id={`${id}-construidos`} inputMode="numeric" className="campo max-w-40" value={construidos} onChange={(e) => setConstruidos(e.target.value)} placeholder="0" />
          </div>
        )}

        {atividade === "venda-imoveis" && (
          <>
            <div className="mt-4">
              <label htmlFor={`${id}-imoveis-ano`} className="rotulo">3. Neste ano, quantos imóveis comprados havia menos de 5 anos você já vendeu?</label>
              <input id={`${id}-imoveis-ano`} inputMode="numeric" className="campo max-w-40" value={imoveisAno} onChange={(e) => setImoveisAno(e.target.value)} placeholder="0" />
            </div>
            <div className="mt-4">
              <label htmlFor={`${id}-construidos-ano`} className="rotulo">E neste ano, quantos imóveis construídos por você já vendeu?</label>
              <input id={`${id}-construidos-ano`} inputMode="numeric" className="campo max-w-40" value={construidosAno} onChange={(e) => setConstruidosAno(e.target.value)} placeholder="0" />
            </div>
          </>
        )}

        {pedeReceita && (
          <div className="mt-5">
            <label htmlFor={`${id}-receita`} className="rotulo">
              {atividade === "aluguel" ? "3. " : "2. "}
              {rotuloReceita}
            </label>
            <div className="flex max-w-xs items-center gap-2">
              <span className="text-suave">R$</span>
              <input id={`${id}-receita`} inputMode="decimal" className="campo" value={receita} onChange={(e) => setReceita(e.target.value)} placeholder="60.000" />
            </div>
          </div>
        )}

        {atividade === "aluguel" && (
          <div className="mt-4">
            <label htmlFor={`${id}-receita-ano`} className="rotulo">4. E neste ano, quanto já recebeu de aluguel? (se nada, escreva 0)</label>
            <div className="flex max-w-xs items-center gap-2">
              <span className="text-suave">R$</span>
              <input id={`${id}-receita-ano`} inputMode="decimal" className="campo" value={receitaCorrente} onChange={(e) => setReceitaCorrente(e.target.value)} placeholder="0" />
            </div>
          </div>
        )}

        {(atividade === "autonomo" || atividade === "produtor-rural") && (
          <label className="mt-4 flex items-start gap-2.5 text-sm leading-snug">
            <input type="checkbox" checked={optou} onChange={(e) => setOptou(e.target.checked)} className="mt-0.5 size-4 shrink-0" />
            <span>Escolhi (ou quero escolher) o regime regular da CBS e do IBS mesmo abaixo do limite</span>
          </label>
        )}

        <button type="submit" disabled={!atividade} className="botao-primario mt-6 w-full sm:w-auto">
          Ver a resposta
        </button>
      </form>

      {resposta && (
        <div ref={caixa} tabIndex={-1} role="status" className={`mt-6 border-l-4 px-4 py-4 outline-none sm:px-5 ${ESTILO[resposta.situacao]}`}>
          <p className="font-serif text-xl font-semibold leading-snug text-tinta">{resposta.titulo}</p>
          {resposta.explicacao.map((p) => (
            <p key={p} className="mt-3 leading-7 text-tinta">{p}</p>
          ))}
          {resposta.passos.length > 0 && (
            <>
              <p className="mt-5 font-semibold text-tinta">O que fazer agora</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 leading-7 text-tinta">
                {resposta.passos.map((p) => <li key={p}>{p}</li>)}
              </ol>
            </>
          )}
          {resposta.base.length > 0 && (
            <>
              <p className="mt-5 text-sm font-semibold text-suave">Em que a resposta se apoia</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-suave">
                {resposta.base.map((b) => <li key={b}>{b}</li>)}
              </ul>
            </>
          )}
          {resposta.situacao === "entra" && (
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={atividade === "aluguel" ? "/imposto-2027/aluguel-residencial" : "/#calculadora"} className="botao-primario">
                {atividade === "aluguel" ? "Ver a conta do aluguel" : "Simular o imposto de uma venda"}
              </Link>
            </div>
          )}
          <p className="mt-5 text-xs leading-relaxed text-suave">
            É uma orientação a partir das suas respostas, não um parecer. Confirme com um contador antes de se inscrever ou mudar a forma de trabalhar.
          </p>
        </div>
      )}
    </section>
  );
}
