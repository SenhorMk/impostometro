"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { atividadePorId, buscarAtividades, pareceCnae, SUGESTOES_INICIAIS, type Atividade } from "@/lib/busca";
import type { CodigoOficial } from "@/lib/codigos";
import { lerValor } from "@/lib/formato";
import type { ResultadoCalculo } from "@/lib/tipos";
import type { RespostaBuscaOficial, ResultadoBuscaOficial } from "@/lib/busca-oficial-tipos";
import { contarEvento } from "@/lib/funil";
import { Resultado } from "./Resultado";
import { LerFotoNota, type Preenchimento } from "./LerFotoNota";

const UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
  "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
];

const CAPITAIS: Record<string, number> = {
  AC: 1200401, AL: 2704302, AM: 1302603, AP: 1600303, BA: 2927408, CE: 2304400, DF: 5300108,
  ES: 3205309, GO: 5208707, MA: 2111300, MG: 3106200, MS: 5002704, MT: 5103403, PA: 1501402,
  PB: 2507507, PE: 2611606, PI: 2211001, PR: 4106902, RJ: 3304557, RN: 2408102, RO: 1100205,
  RR: 1400100, RS: 4314902, SC: 4205407, SE: 2800308, SP: 3550308, TO: 1721000,
};

type Escolha =
  | { modo: "atividade"; atividade: Atividade }
  | { modo: "codigo"; tipo: "ncm" | "nbs"; codigo: string; cClassTrib: string }
  | { modo: "oficial"; oficial: CodigoOficial; cClassTrib: string };

type Opcao =
  | { tipo: "atividade"; atividade: Atividade }
  | { tipo: "oficial"; oficial: CodigoOficial }
  | { tipo: "classificacao"; item: ResultadoBuscaOficial };

function lembrar<T>(chave: string, valor?: T): T | null {
  try {
    if (valor === undefined) return JSON.parse(localStorage.getItem(chave) ?? "null");
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* navegação anônima: tudo bem, só não lembramos */
  }
  return null;
}

/** As contas (login) estão configuradas neste site? Sem elas, nada de histórico. */
const CONTAS_LIGADAS = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

function descricaoDaEscolha(escolha: Escolha | null): string {
  if (escolha?.modo === "atividade") return escolha.atividade.nome;
  if (escolha?.modo === "codigo") return `${escolha.tipo.toUpperCase()} ${escolha.codigo}`;
  if (escolha?.modo === "oficial") return `${escolha.oficial.tipo.toUpperCase()} ${escolha.oficial.codigo}`;
  return "";
}

export function Calculadora() {
  const [consulta, setConsulta] = useState("");
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(0);
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [modoCodigo, setModoCodigo] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [cClassTrib, setCClassTrib] = useState("000001");
  const [valor, setValor] = useState("");
  const [uf, setUf] = useState("SP");
  const [municipios, setMunicipios] = useState<[number, string][]>([]);
  const [municipio, setMunicipio] = useState<number>(CAPITAIS.SP);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  /** T38: qual campo tem o problema, para marcar (aria-invalid), ligar à mensagem e levar o foco até ele. */
  const [campoComErro, setCampoComErro] = useState<"atividade" | "codigo" | "valor" | null>(null);
  const [resultado, setResultado] = useState<ResultadoCalculo | null>(null);
  /** T18/T62: onde o cálculo foi guardado (null = não guardou: sem login ou falha). */
  const [guardado, setGuardado] = useState<{ empresa: string | null } | null>(null);
  const [oficiais, setOficiais] = useState<CodigoOficial[]>([]);
  const [classificacoes, setClassificacoes] = useState<ResultadoBuscaOficial[]>([]);
  const [buscandoOficiais, setBuscandoOficiais] = useState(false);
  /** T60: aviso depois de preencher pela foto da nota */
  const [avisoFoto, setAvisoFoto] = useState<string | null>(null);
  const codigoRef = useRef<HTMLInputElement>(null);
  const resultadoRef = useRef<HTMLDivElement>(null);
  const listaId = useId();

  const sugestoes = useMemo(
    () => (consulta.trim().length >= 2 ? buscarAtividades(consulta) : SUGESTOES_INICIAIS),
    [consulta],
  );

  // T10: além do dicionário, busca nas tabelas oficiais de NCM e NBS da Receita.
  const termoOficial = escolha === null && consulta.trim().length >= 3 ? consulta.trim() : "";
  useEffect(() => {
    if (!termoOficial) return;
    let cancelado = false;
    let registro: ReturnType<typeof setTimeout> | undefined;
    const espera = setTimeout(() => {
      setBuscandoOficiais(true);
      fetch(`/api/codigos?q=${encodeURIComponent(termoOficial)}`)
        .then((r) => r.json())
        .then(async (lista: CodigoOficial[]) => {
          if (cancelado) return;
          setOficiais(lista);
          // Nada no dicionário nem nos produtos/serviços: procura nas descrições das classificações
          // (cClassTrib). A busca sem resultado é registrada logo abaixo, depois de uma pausa.
          let achadas: ResultadoBuscaOficial[] = [];
          // Só parecidos (parte das palavras) contam como "não achou" para procurar mais e registrar.
          const exatos = lista.filter((o) => !o.parecido);
          if (exatos.length === 0 && buscarAtividades(termoOficial).length === 0) {
            const r = await fetch(`/api/busca-oficial?q=${encodeURIComponent(termoOficial)}`);
            if (r.ok) achadas = ((await r.json()) as RespostaBuscaOficial).resultados.filter((x) => x.tipo === "classificacao");
          }
          if (cancelado) return;
          setClassificacoes(achadas);
          // Nada achado em lugar nenhum: só registra a busca se a pessoa parar de digitar por 2 segundos,
          // para não guardar cada pedaço da palavra ("hardwa", "hardwar"...).
          if (exatos.length === 0 && achadas.length === 0 && buscarAtividades(termoOficial).length === 0) {
            registro = setTimeout(() => {
              void fetch(`/api/busca-oficial?q=${encodeURIComponent(termoOficial)}&registrar=1`).catch(() => {});
            }, 2000);
          }
        })
        .catch(() => {
          if (!cancelado) {
            setOficiais([]);
            setClassificacoes([]);
          }
        })
        .finally(() => !cancelado && setBuscandoOficiais(false));
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
      clearTimeout(registro);
    };
  }, [termoOficial]);

  const opcoes: Opcao[] = useMemo(
    () => [
      ...sugestoes.map((a) => ({ tipo: "atividade" as const, atividade: a })),
      ...(termoOficial ? oficiais.slice(0, sugestoes.length >= 3 ? 3 : 6) : []).map((o) => ({ tipo: "oficial" as const, oficial: o })),
      ...(termoOficial ? classificacoes : []).map((c) => ({ tipo: "classificacao" as const, item: c })),
    ],
    [sugestoes, oficiais, classificacoes, termoOficial],
  );

  // Carrega as cidades do estado. Na primeira vez, recupera o último estado/cidade
  // escolhidos neste navegador.
  const restaurado = useRef(false);
  useEffect(() => {
    let cancelado = false;
    fetch(`/api/municipios?uf=${uf}`)
      .then((r) => r.json())
      .then((lista: [number, string][]) => {
        if (cancelado) return;
        if (!restaurado.current) {
          restaurado.current = true;
          const salvo = lembrar<{ uf: string; municipio: number }>("calc:local");
          if (salvo && UFS.includes(salvo.uf) && salvo.uf !== uf) {
            setUf(salvo.uf); // recarrega com o estado salvo
            setMunicipio(salvo.municipio);
            return;
          }
          if (salvo && lista.some(([c]) => c === salvo.municipio)) {
            setMunicipios(lista);
            setMunicipio(salvo.municipio);
            return;
          }
        }
        setMunicipios(lista);
        setMunicipio((atual) => (lista.some(([c]) => c === atual) ? atual : (CAPITAIS[uf] ?? lista[0]?.[0])));
      })
      .catch(() => setMunicipios([]));
    return () => {
      cancelado = true;
    };
  }, [uf]);

  function escolherAtividade(a: Atividade) {
    setEscolha({ modo: "atividade", atividade: a });
    setConsulta(a.nome);
    setAberto(false);
    setErro(null);
    setCampoComErro(null);
  }

  function escolherOficial(o: CodigoOficial) {
    setEscolha({ modo: "oficial", oficial: o, cClassTrib: "000001" });
    setConsulta(o.descricao);
    setAberto(false);
    setErro(null);
    setCampoComErro(null);
  }

  /** Classificação achada pela descrição: preenche o cClassTrib e pede o NCM/NBS. */
  function escolherClassificacao(c: ResultadoBuscaOficial) {
    setEscolha(null);
    setCodigo("");
    setCClassTrib(c.codigo);
    setModoCodigo(true);
    setAberto(false);
    setErro(null);
    setCampoComErro(null);
    requestAnimationFrame(() => codigoRef.current?.focus());
  }

  /** T60: a pessoa conferiu a leitura da foto; só preenche os campos, o cálculo continua no botão. */
  function preencherPelaFoto(p: Preenchimento) {
    setResultado(null);
    if (p.oficial) {
      setModoCodigo(false);
      escolherOficial(p.oficial);
    }
    if (p.valor) setValor(p.valor);
    if (p.uf && UFS.includes(p.uf) && p.uf !== uf) trocarEstado(p.uf);
    const faltando = [!p.oficial && "o que você vende", !p.valor && "o valor"].filter(Boolean).join(" e ");
    setAvisoFoto(
      `Preenchido pela foto${faltando ? `; falta ${faltando}` : ""}. Confira os campos${p.uf ? ", escolha a cidade" : ""} e clique em calcular.`,
    );
  }

  /** Troca o estado e já põe a capital: a cidade do estado anterior nunca vai junto no cálculo. */
  function trocarEstado(novo: string) {
    setUf(novo);
    setMunicipio(CAPITAIS[novo]);
    setMunicipios([]);
  }

  function escolherOpcao(o: Opcao) {
    if (o.tipo === "atividade") escolherAtividade(o.atividade);
    else if (o.tipo === "oficial") escolherOficial(o.oficial);
    else escolherClassificacao(o.item);
  }

  function teclado(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!aberto && (e.key === "ArrowDown" || e.key === "ArrowUp")) setAberto(true);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setDestaque((d) => Math.min(d + 1, opcoes.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setDestaque((d) => Math.max(d - 1, 0));
    } else if (e.key === "Enter" && aberto && opcoes[destaque]) {
      e.preventDefault();
      escolherOpcao(opcoes[destaque]);
    } else if (e.key === "Escape") {
      setAberto(false);
    }
  }

  /** Mostra o erro junto do campo e leva o foco até ele (teclado e leitor de tela). */
  function erroNoCampo(campo: "atividade" | "codigo" | "valor", mensagem: string) {
    setErro(mensagem);
    setCampoComErro(campo);
    requestAnimationFrame(() => document.getElementById(campo)?.focus());
  }

  async function enviar(e?: React.FormEvent, seletivo?: "revenda" | "fabricacao") {
    e?.preventDefault();
    if (carregando) return; // T38: Enter repetido não manda o mesmo cálculo duas vezes
    setErro(null);
    setCampoComErro(null);

    let pedidoBase: { tipo: "ncm" | "nbs"; codigo: string; cClassTrib: string };
    if (modoCodigo) {
      const limpo = codigo.replace(/\D/g, "");
      if (limpo.length !== 8 && limpo.length !== 9) {
        erroNoCampo("codigo", "Digite um NCM (8 números) ou um NBS (9 números).");
        return;
      }
      pedidoBase = { tipo: limpo.length === 8 ? "ncm" : "nbs", codigo: limpo, cClassTrib };
      setEscolha({ modo: "codigo", ...pedidoBase });
    } else if (escolha?.modo === "atividade") {
      const a = escolha.atividade;
      pedidoBase = { tipo: a.tipo as "ncm" | "nbs", codigo: a.codigo, cClassTrib: a.cClassTrib };
    } else if (escolha?.modo === "oficial") {
      pedidoBase = { tipo: escolha.oficial.tipo, codigo: escolha.oficial.codigo, cClassTrib: escolha.cClassTrib };
    } else {
      erroNoCampo("atividade", "Escolha na lista o que você vende.");
      setAberto(true);
      return;
    }

    const v = lerValor(valor);
    if (!v || v <= 0) {
      erroNoCampo("valor", "Informe o valor da venda.");
      return;
    }
    if (municipios.length === 0 || !municipios.some(([c]) => c === municipio)) {
      setErro("Espere carregar as cidades do estado e confira a cidade.");
      return;
    }

    setCarregando(true);
    lembrar("calc:local", { uf, municipio });
    try {
      const r = await fetch("/api/calcular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...pedidoBase, valor: v, municipio, uf, ...(seletivo ? { seletivo } : {}) }),
      });
      const json = await lerResposta(r);
      setResultado(json);
      setAvisoFoto(null);
      setGuardado(null);
      if (json.ok) {
        contarEvento("calculo_gratis");
        // T18: quem está logado ganha o cálculo no histórico. O módulo de login só carrega
        // quando as contas estão ligadas, para não pesar a página de quem não tem conta.
        if (CONTAS_LIGADAS) {
          const nome = municipios.find(([c]) => c === municipio)?.[1];
          const descricao = descricaoDaEscolha(
            modoCodigo ? { modo: "codigo", ...pedidoBase } : escolha,
          );
          // T62: vai para a empresa escolhida na troca rápida da conta (ou sem empresa).
          void Promise.all([import("@/lib/historico"), import("@/lib/historico-navegador")])
            .then(([h, n]) => n.salvarNoHistorico(h.calculoManual(json, descricao, nome ? `${nome}/${uf}` : uf)))
            .then((r) => r.estado === "salvo" && setGuardado({ empresa: r.empresa }));
        }
      }
      requestAnimationFrame(() =>
        resultadoRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
      );
    } catch {
      setResultado({ ok: false, estado: "FORA_DO_AR", mensagem: "Sem conexão. Verifique a internet e tente de novo." });
    } finally {
      setCarregando(false);
    }
  }

  const nomeCidade = municipios.find(([c]) => c === municipio)?.[1];

  return (
    <div className="w-full">
      <LerFotoNota aoPreencher={preencherPelaFoto} />
      {avisoFoto && (
        <p role="status" className="mb-3 rounded-lg bg-marca-50 px-3 py-2 text-sm text-marca-900">
          {avisoFoto}
        </p>
      )}
      <form onSubmit={enviar} className="space-y-4" noValidate>
        {/* 1. O que você vende? */}
        {!modoCodigo ? (
          <div className="relative">
            <label htmlFor="atividade" className="rotulo">
              O que você vende?
            </label>
            <input
              id="atividade"
              type="text"
              role="combobox"
              aria-expanded={aberto}
              aria-controls={listaId}
              aria-activedescendant={aberto && opcoes.length > 0 ? `${listaId}-${destaque}` : undefined}
              aria-autocomplete="list"
              aria-invalid={campoComErro === "atividade" || undefined}
              aria-describedby={campoComErro === "atividade" ? "erro-calculo" : undefined}
              autoComplete="off"
              placeholder="Ex.: pizzaria, corte de cabelo, roupas"
              className="campo"
              value={consulta}
              onChange={(e) => {
                setConsulta(e.target.value);
                setEscolha(null);
                setAberto(true);
                setDestaque(0);
              }}
              onFocus={() => setAberto(true)}
              onBlur={() => setTimeout(() => setAberto(false), 150)}
              onKeyDown={teclado}
            />
            {aberto && (
              <ul
                id={listaId}
                role="listbox"
                className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-borda bg-white py-1 shadow-lg"
              >
                {consulta.trim().length < 2 && (
                  <li className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-suave">Mais buscados</li>
                )}
                {opcoes.map((o, i) => (
                  <li
                    key={o.tipo === "atividade" ? o.atividade.id : o.tipo === "oficial" ? `${o.oficial.tipo}-${o.oficial.codigo}` : `cclasstrib-${o.item.codigo}`}
                    id={`${listaId}-${i}`}
                    role="option"
                    aria-selected={i === destaque}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      escolherOpcao(o);
                    }}
                    onMouseEnter={() => setDestaque(i)}
                    className={`cursor-pointer px-3 py-2.5 text-sm ${i === destaque ? "bg-marca-50 text-marca-900" : "text-tinta"} ${
                      o.tipo !== "atividade" && (i === 0 || opcoes[i - 1].tipo !== o.tipo) ? "border-t border-borda" : ""
                    }`}
                  >
                    {o.tipo === "oficial" && (i === 0 || opcoes[i - 1].tipo !== "oficial") && (
                      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-suave">
                        {o.oficial.parecido ? "Parecidos nas tabelas oficiais (confira se é o seu caso)" : "Nas tabelas oficiais da Receita"}
                      </span>
                    )}
                    {o.tipo === "classificacao" && (i === 0 || opcoes[i - 1].tipo !== "classificacao") && (
                      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-suave">Classificações da reforma</span>
                    )}
                    {o.tipo === "classificacao" ? (
                      <span className="block">
                        <span className="line-clamp-2">{o.item.descricao}</span>
                        <span className="mt-0.5 block text-xs text-suave">cClassTrib {o.item.codigo} · depois informe o NCM ou NBS</span>
                      </span>
                    ) : o.tipo === "atividade" ? (
                      <span className="flex items-center justify-between gap-3">
                        <span>{o.atividade.nome}</span>
                        <span className="shrink-0 text-xs text-suave">{o.atividade.tipo === "nbs" ? "serviço" : "produto"}</span>
                      </span>
                    ) : (
                      <span className="flex items-start justify-between gap-3">
                        <span className="line-clamp-2">{o.oficial.descricao}</span>
                        <span className="shrink-0 text-xs text-suave">
                          {o.oficial.tipo.toUpperCase()} {o.oficial.codigo}
                        </span>
                      </span>
                    )}
                  </li>
                ))}
                {opcoes.length === 0 && buscandoOficiais && <li className="px-3 py-3 text-sm text-suave">Procurando nas tabelas oficiais…</li>}
                {opcoes.length === 0 && !buscandoOficiais && consulta.trim().length >= 2 && (
                  <li className="px-3 py-3 text-sm text-suave">
                    {pareceCnae(consulta) ? (
                      <>
                        Isso parece um código CNAE, que é a atividade da empresa. Aqui a busca é pelo que você vende: escreva em
                        palavras (ex.: “consultoria”, “roupas”) ou{" "}
                      </>
                    ) : (
                      <>Não achamos “{consulta}”. Tente uma palavra mais simples ou{" "}</>
                    )}
                    <button
                      type="button"
                      className="font-medium text-marca-700 underline"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setModoCodigo(true);
                      }}
                    >
                      digite o código NCM ou NBS
                    </button>
                    .
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {SUGESTOES_VAZIO.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          className="rounded-full border border-borda px-2.5 py-1 text-xs text-tinta hover:bg-marca-50"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            escolherAtividade(a);
                          }}
                        >
                          {a.nome}
                        </button>
                      ))}
                    </span>
                  </li>
                )}
              </ul>
            )}
            {escolha?.modo === "oficial" && (
              <div className="mt-2 rounded-xl border border-borda bg-white p-3 text-sm">
                <p className="text-suave">
                  Código oficial: <strong className="text-tinta">{escolha.oficial.tipo.toUpperCase()} {escolha.oficial.codigo}</strong>
                </p>
                {escolha.oficial.especiais.length > 0 && (
                  <div className="mt-2">
                    <label htmlFor="tratamento" className="rotulo">
                      Tratamento tributário
                    </label>
                    <select
                      id="tratamento"
                      className="campo"
                      value={escolha.cClassTrib}
                      onChange={(e) => setEscolha({ ...escolha, cClassTrib: e.target.value })}
                    >
                      <option value="000001">Tributação integral (000001)</option>
                      {escolha.oficial.especiais.map((c) => (
                        <option key={c.cClassTrib} value={c.cClassTrib}>
                          {c.descricao} ({c.cClassTrib})
                        </option>
                      ))}
                    </select>
                    <p className="mt-1.5 text-xs text-suave">
                      A lei prevê tratamento especial para este código em alguns casos. Escolha um deles só se a sua venda se
                      encaixa; na dúvida, confirme com o seu contador.
                    </p>
                  </div>
                )}
              </div>
            )}
            <button type="button" onClick={() => setModoCodigo(true)} className="mt-1.5 text-xs text-suave underline hover:text-tinta">
              Sei o código NCM ou NBS
            </button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div>
              <label htmlFor="codigo" className="rotulo">
                Código NCM (produto) ou NBS (serviço)
              </label>
              <input
                id="codigo"
                ref={codigoRef}
                inputMode="numeric"
                aria-invalid={campoComErro === "codigo" || undefined}
                aria-describedby={campoComErro === "codigo" ? "erro-calculo" : undefined}
                placeholder="Ex.: 61091000"
                className="campo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cclasstrib" className="rotulo">
                cClassTrib
              </label>
              <input
                id="cclasstrib"
                inputMode="numeric"
                className="campo sm:w-32"
                value={cClassTrib}
                onChange={(e) => setCClassTrib(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </div>
            <p className="text-xs text-suave sm:col-span-2">
              000001 é a tributação integral. Não sabe o cClassTrib? Pergunte ao seu contador ou{" "}
              <button type="button" onClick={() => setModoCodigo(false)} className="font-medium text-marca-700 underline">
                volte para a busca
              </button>
              .
            </p>
          </div>
        )}

        {/* 2. Valor */}
        <div>
          <label htmlFor="valor" className="rotulo">
            Valor da venda
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave">R$</span>
            <input
              id="valor"
              inputMode="decimal"
              aria-invalid={campoComErro === "valor" || undefined}
              aria-describedby={campoComErro === "valor" ? "erro-calculo" : undefined}
              placeholder="1.000,00"
              className="campo pl-10"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
          </div>
        </div>

        {/* 3. Onde */}
        <div className="grid grid-cols-[5.5rem_1fr] gap-3">
          <div>
            <label htmlFor="uf" className="rotulo">
              Estado
            </label>
            <select id="uf" className="campo" value={uf} onChange={(e) => trocarEstado(e.target.value)}>
              {UFS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="municipio" className="rotulo">
              Cidade
            </label>
            <select
              id="municipio"
              className="campo"
              value={municipio}
              onChange={(e) => setMunicipio(Number(e.target.value))}
              disabled={municipios.length === 0}
            >
              {municipios.map(([c, n]) => (
                <option key={c} value={c}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        {erro && (
          <p id="erro-calculo" role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {erro}
          </p>
        )}

        <button type="submit" disabled={carregando} aria-busy={carregando} className="botao-primario w-full py-3.5 text-base">
          {carregando ? "Calculando…" : "Calcular meu imposto de 2027"}
        </button>
        <p className="text-center text-xs text-suave">
          Grátis, sem cadastro. Mesma conta da calculadora oficial da Receita Federal.{" "}
          <Link href="/ajuda/simular" className="underline hover:text-tinta">Como usar</Link>
        </p>
      </form>

      <div ref={resultadoRef} aria-live="polite">
        {resultado && (
          <div className="mt-6">
            <Resultado
              resultado={resultado}
              descricao={descricaoDaEscolha(escolha)}
              cidade={nomeCidade ? `${nomeCidade}/${uf}` : uf}
              aoEscolherSeletivo={(s) => void enviar(undefined, s)}
              proximoPasso={<ProximoPasso comConta={guardado !== null} />}
            />
            {guardado && (
              <p className="mt-3 text-sm text-suave" role="status">
                Guardado no histórico{guardado.empresa ? <> de <strong className="text-tinta">{guardado.empresa}</strong></> : null}.{" "}
                <Link href="/conta/historico" className="text-marca-700 underline">
                  Ver histórico
                </Link>
                {guardado.empresa && (
                  <>
                    {" · "}
                    <Link href="/conta" className="text-marca-700 underline">
                      trocar de empresa
                    </Link>
                  </>
                )}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Atalhos mostrados quando a busca não acha nada (as dúvidas mais comuns das buscas sem resultado). */
const SUGESTOES_VAZIO = ["consultoria-empresarial", "servicos-administrativos", "representante-comercial", "aulas-cursos-livres"]
  .map(atividadePorId)
  .filter((a): a is Atividade => Boolean(a));

/**
 * T73: depois do primeiro cálculo, o próximo passo. 6 em cada 10 visitas calculam e vão embora
 * (relatório de 14/12/2026); aqui a pessoa vê o que ganha com a conta e com a importação de notas.
 */
function ProximoPasso({ comConta }: { comConta: boolean }) {
  return (
    <div className="mt-5 rounded-xl bg-fundo p-4">
      <p className="font-medium">E agora? Leve isso para o mês inteiro</p>
      <p className="mt-1 text-sm text-suave">
        Tem as notas do mês? Envie os XML (NF-e, NFC-e ou NFS-e nacional) e veja a CBS e o IBS de todas de uma vez.
        {!comConta && " Com uma conta grátis, você também guarda os cálculos e compara os meses."}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
        <Link href="/importar" className="botao-primario px-4 py-2 text-sm">
          Calcular minhas notas
        </Link>
        {!comConta && (
          <Link href="/entrar" className="botao-secundario px-4 py-2 text-sm">
            Criar conta grátis
          </Link>
        )}
        <Link href="/demonstracao" className="font-semibold text-marca-700 underline">
          Ver um mês de exemplo
        </Link>
      </div>
    </div>
  );
}

/**
 * T38: lê a resposta do /api/calcular sem confundir erro do servidor com falta de internet.
 * O servidor pode devolver página de erro (não JSON), limite de pedidos (429) ou pedido inválido.
 */
async function lerResposta(r: Response): Promise<ResultadoCalculo> {
  let json: unknown = null;
  try {
    json = await r.json();
  } catch {
    /* resposta sem JSON (erro da hospedagem) */
  }
  if (json && typeof json === "object" && "ok" in json && (json as { ok: unknown }).ok === true) return json as ResultadoCalculo;
  const mensagemDoServidor = json && typeof json === "object" ? (json as { mensagem?: unknown; erro?: unknown }) : {};
  const texto = typeof mensagemDoServidor.mensagem === "string" ? mensagemDoServidor.mensagem : typeof mensagemDoServidor.erro === "string" ? mensagemDoServidor.erro : null;
  if (json && typeof json === "object" && "estado" in json && texto) return json as ResultadoCalculo;
  if (r.status === 429) return { ok: false, estado: "LIMITE", mensagem: texto ?? "Muitos pedidos seguidos. Espere um minuto e tente de novo." };
  if (r.status >= 500 || !json)
    return { ok: false, estado: "FALHA_TECNICA", mensagem: "O cálculo falhou do nosso lado. Tente de novo em alguns segundos; se continuar, fale com a gente." };
  return { ok: false, estado: "INCONSISTENCIA_ENTRADA", mensagem: texto ?? "Não conseguimos calcular com esses dados. Confira e tente de novo." };
}
