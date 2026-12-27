"use client";

/**
 * Importação de XML de notas (T16) e cálculo do lote (T17).
 *
 * Tudo que envolve o ARQUIVO acontece aqui no navegador: abrir o .zip, ler o XML
 * e jogar fora o que é do cliente final (nome, CPF, endereço). Para o servidor só
 * vão os dados fiscais de cada item (NCM ou NBS, valor, quantidade, classificação, data e
 * município), em pedidos de até 50 notas.
 *
 * T34: antes de calcular, a análise é "preparada" (src/lib/preparo.ts): empresa, mês,
 * notas repetidas, canceladas, de outra empresa ou de outro mês ficam de fora COM motivo,
 * e a pessoa vê se a cobertura é parcial. Dá para somar arquivos de mais de um envio.
 *
 * T35: cada classificação tem origem (da nota, sugerida, confirmada) e vale para NCM + CFOP.
 * Calcular sem confirmar gera um RASCUNHO. Mudar a classificação gera uma nova revisão,
 * e a anterior continua no histórico. Ver src/lib/premissas.ts.
 */
import Link from "next/link";
import { unzipSync } from "fflate";
import { useMemo, useState } from "react";
import { dataBR } from "@/lib/formato";
import { INICIO_COBRANCA } from "@/lib/calendario";
import type { NotaCalculada, NotaParaCalcular, RespostaLote } from "@/lib/lote";
import { codigoDoItem, ErroZip, filtroXmlDoZip, lerNota, type EventoNota, type NotaLida } from "@/lib/nfe";
import { documentoLegivel, mesLegivel, nomeDoMotivo, prepararAnalise, type Escopo, type MotivoFora } from "@/lib/preparo";
import { calculoLote } from "@/lib/historico";
import { resumirCobertura } from "@/lib/relatorio";
import { compararCenarios, type Cenario } from "@/lib/cenarios";
import {
  aplicarClassificacoes,
  contextoDoItem,
  contextoLegivel,
  guardarMemoria,
  lerMemoria,
  mudancasEntre,
  precisaClassificar,
  resumirPremissas,
  valorDoContexto,
  type Premissas,
} from "@/lib/premissas";
import { salvarNoHistorico } from "@/lib/historico-navegador";
import { contarEvento } from "@/lib/funil";
import { cabecalhoLogin, useSessao } from "@/lib/sessao";
import { avisoEmitenteDiferente, empresaDasNotas, rotuloEmpresa } from "@/lib/empresas";
import { useEmpresas } from "@/lib/empresas-navegador";
import { juntarResultado, pedidoDaNota } from "@/lib/lote-pedidos";
import { ResultadoLote, type LoteCalculado } from "./ResultadoLote";
import { ComparacaoCenarios } from "./ComparacaoCenarios";
import { ImportacoesGuardadas } from "./ImportacoesGuardadas";

const LIMITE_NOTAS = 500;
const NOTAS_POR_PEDIDO = 50;
const LIMITE_BYTES = 200 * 1024 * 1024; // 200 MB somando todos os arquivos

type Rejeitada = { arquivo: string; motivo: string };
type InfoCodigo = { descricao: string; especiais: { cClassTrib: string; descricao: string }[] } | null;

/** localStorage pode não existir (modo privado, bloqueado): sem ele, só não lembra escolhas. */
function armazenamento(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Abre os arquivos escolhidos (XML soltos ou .zip) e devolve os textos dos XMLs. */
async function abrirArquivos(arquivos: File[]): Promise<{ xmls: { nome: string; texto: string }[]; rejeitadas: Rejeitada[] }> {
  const xmls: { nome: string; texto: string }[] = [];
  const rejeitadas: Rejeitada[] = [];
  const decodificar = new TextDecoder("utf-8");
  for (const f of arquivos) {
    const nome = f.name.toLowerCase();
    if (nome.endsWith(".zip")) {
      try {
        // Segurança: o filtro recusa "zip bomba" antes de descompactar (src/lib/nfe.ts).
        const conteudo = unzipSync(new Uint8Array(await f.arrayBuffer()), { filter: filtroXmlDoZip() });
        const nomes = Object.keys(conteudo);
        if (nomes.length === 0) rejeitadas.push({ arquivo: f.name, motivo: "O .zip não tem nenhum arquivo .xml." });
        for (const n of nomes) xmls.push({ nome: `${f.name} › ${n.split("/").pop()}`, texto: decodificar.decode(conteudo[n]) });
      } catch (e) {
        rejeitadas.push({ arquivo: f.name, motivo: e instanceof ErroZip ? e.message : "Não conseguimos abrir este .zip." });
      }
    } else if (nome.endsWith(".xml")) {
      xmls.push({ nome: f.name, texto: await f.text() });
    } else {
      rejeitadas.push({ arquivo: f.name, motivo: "Envie arquivos .xml ou .zip." });
    }
  }
  return { xmls, rejeitadas };
}

/** limiteNotas: quantas notas por lote esta pessoa pode mandar (o servidor decide; T37). */
export function Importador({ limiteNotas = LIMITE_NOTAS }: { limiteNotas?: number }) {
  // Tudo que foi lido (de um ou mais envios). O que entra na conta sai do "preparo" abaixo.
  const [lidas, setLidas] = useState<NotaLida[]>([]);
  const [eventos, setEventos] = useState<EventoNota[]>([]);
  const [rejeitadas, setRejeitadas] = useState<Rejeitada[]>([]);
  const [escopo, setEscopo] = useState<Escopo>({ empresa: null, periodo: null });
  const [lendo, setLendo] = useState(false);
  const [infoCodigos, setInfoCodigos] = useState<Record<string, InfoCodigo>>({});
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const [confirmado, setConfirmado] = useState(false);
  const [progresso, setProgresso] = useState<{ feitas: number; total: number } | null>(null);
  const [resultado, setResultado] = useState<LoteCalculado | null>(null);
  /** notas como foram calculadas (com a classificação usada em cada item) */
  const [notasDoResultado, setNotasDoResultado] = useState<NotaLida[]>([]);
  /** revisões anteriores desta análise, nesta tela (o histórico da conta guarda todas) */
  const [anteriores, setAnteriores] = useState<{ premissas: Premissas; totalCentavos: number; quando: string; cenario: Cenario }[]>([]);
  /** T36: quando o resultado atual foi calculado, e com qual revisão anterior ele está sendo comparado */
  const [calculadoEm, setCalculadoEm] = useState("");
  const [comparandoCom, setComparandoCom] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  // T62: em qual empresa da conta o resultado fica guardado. null = escolha automática.
  const sessao = useSessao();
  const contas = useEmpresas(sessao.configurado ? (sessao.usuario?.id ?? null) : null);
  const [empresaEscolhida, setEmpresaEscolhida] = useState<string | null>(null);
  /** O que aconteceu com o resultado no histórico da conta (null = sem login, nada a dizer além do convite). */
  const [guardado, setGuardado] = useState<Guardado | null>(null);
  const logado = sessao.configurado && Boolean(sessao.usuario);

  const preparo = useMemo(
    () => prepararAnalise({ lidas, eventos, escopo, limiteNotas, arquivosNaoLidos: rejeitadas.length }),
    [lidas, eventos, escopo, limiteNotas, rejeitadas.length],
  );
  const notas = preparo.aceitas;

  /** Itens sem cClassTrib na nota, agrupados por contexto (NCM + CFOP, ou NBS no serviço). */
  const aClassificar = useMemo(() => {
    const m = new Map<string, { contexto: string; tipo: "NCM" | "NBS"; codigo: string; cfop: string; itens: number; exemplo: string }>();
    for (const n of notas)
      for (const i of n.itens)
        if (precisaClassificar(i)) {
          const contexto = contextoDoItem(i);
          const g = m.get(contexto) ?? { contexto, ...codigoDoItem(i), cfop: i.cfop, itens: 0, exemplo: i.descricao };
          g.itens++;
          m.set(contexto, g);
        }
    return [...m.values()].sort((a, b) => b.itens - a.itens || a.contexto.localeCompare(b.contexto));
  }, [notas]);

  // Escolhas confirmadas antes, só desta empresa (voltam como "usada antes" e precisam de nova confirmação).
  const empresa = preparo.escopo.empresa;
  // T62: as notas vão para a empresa da conta com o mesmo CNPJ do emitente; senão, a empresa em uso.
  const escolhePorEmpresa = contas.modo === "varias" && contas.empresas.length > 0;
  const emitente = empresa && empresa !== "todas" ? empresa : null;
  const destino = !escolhePorEmpresa
    ? undefined
    : empresaEscolhida && contas.empresas.some((e) => e.id === empresaEscolhida)
      ? empresaEscolhida
      : empresaDasNotas(contas.empresas, emitente, contas.ativa);
  const avisoDestino = escolhePorEmpresa ? avisoEmitenteDiferente(contas.empresas.find((e) => e.id === destino) ?? null, emitente) : null;
  const memoria = useMemo(() => (empresa === "todas" ? {} : lerMemoria(empresa, armazenamento())), [empresa]);
  const valorDe = (contexto: string) => valorDoContexto(contexto, escolhas, memoria);

  /** somar = juntar com o que já foi enviado (repetidas são detectadas pela chave). */
  async function escolherArquivos(lista: FileList | null, somar = false) {
    const arquivos = Array.from(lista ?? []);
    if (arquivos.length === 0) return;
    setErro(null);
    setResultado(null);
    setConfirmado(false);
    if (arquivos.reduce((s, f) => s + f.size, 0) > LIMITE_BYTES) {
      setErro("Os arquivos passam de 200 MB. Envie as notas em partes menores.");
      return;
    }
    setLendo(true);
    contarEvento("importacao_inicio"); // T22: só o total do dia, sem dado nenhum dos arquivos
    try {
      const { xmls, rejeitadas: rej } = await abrirArquivos(arquivos);
      const novas: NotaLida[] = [];
      const novosEventos: EventoNota[] = [];
      for (const x of xmls) {
        const r = lerNota(x.nome, x.texto);
        if (r.ok) novas.push(r.nota);
        else if (r.evento) novosEventos.push(r.evento);
        else rej.push({ arquivo: r.arquivo, motivo: r.motivo });
      }
      const todas = somar ? [...lidas, ...novas] : novas;
      setLidas(todas);
      setEventos(somar ? [...eventos, ...novosEventos] : novosEventos);
      setRejeitadas(somar ? [...rejeitadas, ...rej] : rej);
      if (!somar) setEscopo({ empresa: null, periodo: null });

      const ncms = [...new Set(todas.flatMap((n) => n.itens.filter(precisaClassificar).map((i) => codigoDoItem(i).codigo)))];
      const novosNcms = ncms.filter((c) => !(c in infoCodigos) || !somar);
      if (!somar) {
        setEscolhas({});
        setAnteriores([]);
      }
      if (novosNcms.length > 0) {
        const r = await fetch(`/api/codigos?codigos=${novosNcms.slice(0, 500).join(",")}`);
        if (r.ok) {
          const info = await r.json();
          setInfoCodigos((antes) => (somar ? { ...antes, ...info } : info));
        }
      }
    } catch (e) {
      console.error(e);
      setErro("Não conseguimos ler os arquivos. Tente de novo.");
    } finally {
      setLendo(false);
    }
  }

  /** confirmar = a pessoa marcou "conferi e confirmo". Sem isso, o resultado é um rascunho. */
  async function calcular(confirmar: boolean) {
    setErro(null);
    setResultado(null);
    const comClassificacao = aplicarClassificacoes(notas, (c) => valorDe(c).codigo, confirmar);
    // Cada nota vira um pedido só com dados fiscais (src/lib/lote-pedidos.ts, o mesmo da demonstração).
    const pedidos: NotaParaCalcular[] = comClassificacao.map(pedidoDaNota);

    const calculadas: (NotaCalculada | null)[] = pedidos.map(() => null);
    const comItens = pedidos.map((p, idx) => ({ p, idx })).filter((x) => x.p.itens.length > 0);
    let versoes = { versaoMotor: "", versaoTabelaMotor: "", versaoTabelaAliquotas: "" };
    setProgresso({ feitas: 0, total: notas.length });
    try {
      for (let k = 0; k < comItens.length; k += NOTAS_POR_PEDIDO) {
        const parte = comItens.slice(k, k + NOTAS_POR_PEDIDO);
        const r = await fetch("/api/calcular-lote", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(await cabecalhoLogin()) },
          body: JSON.stringify({ notas: parte.map((x) => x.p) }),
        });
        const corpo = await r.json();
        if (!r.ok) throw new Error(corpo?.erro ?? "Falha no cálculo.");
        const resp = corpo as RespostaLote;
        versoes = { versaoMotor: resp.versaoMotor, versaoTabelaMotor: resp.versaoTabelaMotor, versaoTabelaAliquotas: resp.versaoTabelaAliquotas };
        resp.notas.forEach((nc, j) => (calculadas[parte[j].idx] = nc));
        setProgresso({ feitas: Math.min(k + NOTAS_POR_PEDIDO, comItens.length), total: comItens.length });
      }
    } catch (e) {
      setErro(`O cálculo parou no meio: ${(e as Error).message} Nada foi somado.`);
      setProgresso(null);
      return;
    }

    // Junta o que voltou com os itens que nem foram enviados (sem NCM/NBS válido).
    const final = notas.map((n, idx): NotaCalculada => juntarResultado(n, calculadas[idx]));
    const premissas = resumirPremissas(comClassificacao, anteriores.length + 1, confirmar ? new Date().toISOString() : null);
    setResultado({ notas: final, ...versoes, premissas });
    setNotasDoResultado(comClassificacao);
    setCalculadoEm(new Date().toISOString());
    setComparandoCom(null);
    contarEvento("importacao_resultado");
    setProgresso(null);
    if (confirmar && empresa !== "todas") guardarMemoria(empresa, premissas, armazenamento());
    // T18: guarda no histórico da conta (só os dados fiscais; sem travar a tela) e avisa onde ficou (18/12/2026).
    const nomeDestino = destino ? (contas.empresas.find((e) => e.id === destino)?.apelido ?? null) : null;
    if (logado) setGuardado({ estado: "salvando" });
    void salvarNoHistorico(calculoLote({ notas: final, lidas: comClassificacao, ...versoes, premissas, cobertura: resumirCobertura(preparo) }), destino).then(
      (r) =>
        setGuardado(
          r.estado === "salvo" ? { estado: "salvo", empresa: nomeDestino ?? r.empresa, id: r.id } : r.estado === "falha" ? { estado: "falha" } : null,
        ),
      () => setGuardado({ estado: "falha" }),
    );
  }

  /** T35: volta para as classificações sem apagar o resultado atual (que vira uma revisão anterior). */
  function novaRevisao() {
    if (resultado?.premissas) {
      const total = resultado.notas.reduce((s, n) => s + n.totais.cbsCentavos + n.totais.ibsCentavos, 0);
      // T36: guarda o resultado inteiro, como estava, para comparar depois (nunca é alterado).
      const cenario: Cenario = { nome: `Revisão ${resultado.premissas.revisao}`, calculadoEm, lote: resultado, notas: notasDoResultado };
      setAnteriores([...anteriores, { premissas: resultado.premissas, totalCentavos: total, quando: new Date().toISOString(), cenario }]);
    }
    setResultado(null);
    setConfirmado(false);
    setGuardado(null);
  }

  function mudarEscopo(novo: Partial<Escopo>) {
    setEscopo({ ...preparo.escopo, ...novo });
    setResultado(null);
    setAnteriores([]);
  }

  /** T36: compara o resultado atual com uma revisão anterior (a última, se a pessoa não escolher outra). */
  const comparacao = useMemo(() => {
    if (!resultado?.premissas || anteriores.length === 0) return null;
    const original = anteriores[comparandoCom ?? anteriores.length - 1]?.cenario;
    if (!original) return null;
    return compararCenarios(original, { nome: `Revisão ${resultado.premissas.revisao}`, calculadoEm, lote: resultado, notas: notasDoResultado });
  }, [resultado, anteriores, comparandoCom, calculadoEm, notasDoResultado]);

  function recomecar() {
    setLidas([]);
    setEventos([]);
    setEscopo({ empresa: null, periodo: null });
    setEmpresaEscolhida(null);
    setRejeitadas([]);
    setResultado(null);
    setAnteriores([]);
    setEscolhas({});
    setConfirmado(false);
    setErro(null);
    setGuardado(null);
  }

  return (
    <div className="space-y-6">
      {(lidas.length > 0 || rejeitadas.length > 0 || eventos.length > 0) && !lendo && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-tinta bg-white px-4 py-3">
          <p className="text-sm">
            <span className="font-medium">{resultado ? "Importação calculada" : "Importação em andamento"}</span>
            {logado && <span className="text-suave"> · {resultado ? "já está no histórico da conta" : "ao calcular, vai para o histórico da conta"}</span>}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {logado && (
              <Link href="/conta/historico" className="text-suave underline hover:text-tinta">
                Importações guardadas
              </Link>
            )}
            <button type="button" onClick={recomecar} className="botao-secundario px-3.5 py-2 text-sm">
              + Nova importação
            </button>
          </div>
        </div>
      )}

      {lidas.length === 0 && !lendo && (
        <label
          htmlFor="arquivos"
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-borda bg-white px-6 py-12 text-center hover:border-marca-500"
        >
          <span className="text-lg font-semibold text-tinta">Escolha os XMLs das suas notas</span>
          <span className="mt-1 text-sm text-suave">Vários arquivos .xml ou um .zip, até {limiteNotas} notas (NF-e e NFC-e de venda, NFS-e nacional)</span>
          <span className="botao-primario mt-5 px-5 py-2.5 text-sm">Escolher arquivos</span>
          <input
            id="arquivos"
            type="file"
            accept=".xml,.zip,text/xml,application/xml,application/zip"
            multiple
            className="sr-only"
            onChange={(e) => escolherArquivos(e.target.files)}
          />
        </label>
      )}

      {lidas.length === 0 && rejeitadas.length === 0 && eventos.length === 0 && !lendo && logado && <ImportacoesGuardadas />}

      {lendo && <p className="rounded-2xl border border-borda bg-white p-6 text-center text-suave">Lendo as notas no seu computador…</p>}
      {erro && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{erro}</p>}

      {(lidas.length > 0 || rejeitadas.length > 0 || eventos.length > 0) && !lendo && (
        <Cobertura
          preparo={preparo}
          lidas={lidas.length}
          eventos={eventos.length}
          rejeitadas={rejeitadas}
          avisos={notas.flatMap((n) => n.avisos.map((a) => `${n.modelo} ${n.numero}: ${a}`))}
          onEscopo={mudarEscopo}
          onSomar={(f) => escolherArquivos(f, true)}
          onRecomecar={recomecar}
        />
      )}

      {notas.length > 0 && !resultado && !lendo && (
        <section className="rounded-2xl border border-borda bg-white p-5">
          {anteriores.length > 0 && (
            <div className="mb-4 rounded-xl bg-fundo p-3 text-sm">
              <p className="font-medium">Você está na revisão {anteriores.length + 1}. As anteriores continuam guardadas:</p>
              <ul className="mt-1 space-y-0.5 text-xs text-suave">
                {anteriores.map((a) => (
                  <li key={a.premissas.revisao}>
                    Revisão {a.premissas.revisao}
                    {a.premissas.itensSugeridos > 0 ? " (rascunho)" : ""}: {emReaisCentavos(a.totalCentavos)} de CBS + IBS
                  </li>
                ))}
              </ul>
            </div>
          )}
          {aClassificar.length > 0 ? (
            <>
              <h2 className="text-lg font-semibold">Confira a classificação dos produtos e serviços</h2>
              <p className="mt-1 text-sm text-suave">
                Estas notas ainda não trazem a classificação da reforma (cClassTrib). Deixamos uma <strong>sugestão</strong>: tributação integral (000001), que é o
                caso da maioria dos produtos e serviços. Sugestão não é confirmação: se algum produto ou serviço tem redução ou isenção prevista em lei, escolha abaixo. A
                escolha vale para aquele NCM naquele tipo de operação (CFOP) ou, na nota de serviço, para aquele código de serviço (NBS).{" "}
                <Link href="/ajuda#classificacao" className="font-medium text-marca-700 underline">
                  O que é isso?
                </Link>
              </p>
              <ul className="mt-4 divide-y divide-borda">
                {aClassificar.map((g) => {
                  const info = infoCodigos[g.codigo];
                  const v = valorDe(g.contexto);
                  return (
                    <li key={g.contexto} className="grid gap-2 py-3 sm:grid-cols-[1fr_minmax(0,18rem)] sm:items-center">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {contextoLegivel(g.contexto)} · {g.itens} {g.itens === 1 ? "item" : "itens"}
                        </p>
                        <p className="truncate text-xs text-suave">Ex.: {g.exemplo || "sem descrição"}</p>
                        {info && <p className="line-clamp-2 text-xs text-suave">Tabela oficial: {info.descricao}</p>}
                        {info === null && <p className="text-xs text-amber-800">Este {g.tipo} não está na tabela oficial de 2027: a calculadora deve recusar.</p>}
                        <p className={`text-xs ${v.origem === "escolhida" ? "text-marca-700" : "text-amber-800"}`}>
                          {v.origem === "escolhida" ? "Escolhida por você" : v.origem === "usada_antes" ? "Você usou esta antes nesta empresa: confira" : "Sugestão, ainda não confirmada"}
                        </p>
                      </div>
                      <select
                        aria-label={`Classificação de ${contextoLegivel(g.contexto)}`}
                        className="campo text-sm"
                        value={v.codigo}
                        onChange={(e) => {
                          setEscolhas({ ...escolhas, [g.contexto]: e.target.value });
                          setConfirmado(false);
                        }}
                      >
                        <option value="000001">000001 · Tributação integral</option>
                        {v.codigo !== "000001" && !info?.especiais.some((c) => c.cClassTrib === v.codigo) && <option value={v.codigo}>{v.codigo}</option>}
                        {info?.especiais.map((c) => (
                          <option key={c.cClassTrib} value={c.cClassTrib}>
                            {c.cClassTrib} · {c.descricao.slice(0, 80)}
                          </option>
                        ))}
                      </select>
                    </li>
                  );
                })}
              </ul>
              <label className="mt-4 flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
                <span>Conferi e confirmo as classificações acima. Sei que a escolha errada muda o imposto.</span>
              </label>
            </>
          ) : (
            <p className="text-sm text-suave">Todos os itens já trazem a classificação da reforma (cClassTrib) na nota. Vamos usar a da nota.</p>
          )}
          {escolhePorEmpresa && (
            <div className="mt-4 max-w-md">
              <label htmlFor="importar-empresa" className="rotulo">
                Guardar no histórico de
              </label>
              <select id="importar-empresa" className="campo" value={destino ?? ""} onChange={(e) => setEmpresaEscolhida(e.target.value)}>
                {contas.empresas.map((e) => (
                  <option key={e.id} value={e.id}>
                    {rotuloEmpresa(e)}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-suave">O resultado é guardado sozinho ao calcular. Você pode apagar ou mudar de empresa depois, no histórico.</p>
              {avisoDestino && (
                <p className="mt-1.5 bg-amber-50 p-2 text-xs text-amber-900" role="status">
                  {avisoDestino}
                </p>
              )}
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="botao-primario w-full px-5 py-3 sm:w-auto"
              disabled={(aClassificar.length > 0 && !confirmado) || progresso !== null}
              onClick={() => calcular(true)}
            >
              {progresso ? `Calculando… ${progresso.feitas} de ${progresso.total} notas` : `Calcular ${notas.length} ${notas.length === 1 ? "nota" : "notas"}`}
            </button>
            {aClassificar.length > 0 && !confirmado && progresso === null && (
              <button type="button" className="text-sm text-suave underline hover:text-tinta" onClick={() => calcular(false)}>
                Ver um rascunho sem confirmar
              </button>
            )}
          </div>
        </section>
      )}

      {resultado && (
        <>
          <AvisoHistorico guardado={guardado} logado={logado} onNova={recomecar} />
          <ResultadoLote
            resultado={resultado}
            notas={notasDoResultado}
            cobertura={resumirCobertura(preparo)}
            comparacao={comparacao ?? undefined}
          />
          {comparacao && (
            <ComparacaoCenarios
              comparacao={comparacao}
              opcoes={anteriores.map((a) => a.cenario.nome)}
              escolhida={comparandoCom ?? anteriores.length - 1}
              onEscolher={setComparandoCom}
            />
          )}
          {aClassificar.length > 0 && (
            <div className="rounded-2xl border border-borda bg-white p-4 text-sm">
              {anteriores.length > 0 && resultado.premissas && (
                <p className="mb-2 text-suave">
                  Classificações mudadas em relação à revisão {anteriores.at(-1)!.premissas.revisao}:{" "}
                  {mudancasEntre(anteriores.at(-1)!.premissas, resultado.premissas)
                    .map((m) => `${contextoLegivel(m.contexto)}: ${m.de} → ${m.para}`)
                    .join("; ") || "nenhuma (só a confirmação)"}
                  .
                </p>
              )}
              <button type="button" className="botao-secundario" onClick={novaRevisao}>
                {resultado.premissas && resultado.premissas.itensSugeridos > 0 ? "Conferir e confirmar as classificações" : "Mudar classificações (nova revisão)"}
              </button>
              <span className="ml-3 text-xs text-suave">Este resultado continua guardado; o novo vira a revisão {anteriores.length + 2}.</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

type Guardado = { estado: "salvando" } | { estado: "salvo"; empresa: string | null; id: string | null } | { estado: "falha" };

/** Diz, logo acima do resultado, se ele foi guardado no histórico e em qual empresa, com o caminho até lá (18/12/2026). */
function AvisoHistorico({ guardado, logado, onNova }: { guardado: Guardado | null; logado: boolean; onNova: () => void }) {
  if (!logado) {
    return (
      <p className="border border-borda bg-white p-4 text-sm text-suave" role="status">
        Sem login, este resultado não fica guardado: baixe o relatório antes de sair.{" "}
        <Link href="/entrar" className="font-medium text-marca-700 underline">
          Entre
        </Link>{" "}
        para guardar as próximas importações no histórico.
      </p>
    );
  }
  if (!guardado || guardado.estado === "salvando") {
    return (
      <p className="border border-borda bg-white p-4 text-sm text-suave" role="status">
        Guardando no histórico da sua conta…
      </p>
    );
  }
  if (guardado.estado === "falha") {
    return (
      <p className="border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
        Não conseguimos guardar este resultado no histórico agora. Ele continua aqui na tela: baixe o relatório ou calcule de novo daqui a pouco.
      </p>
    );
  }
  return (
    <div className="border border-marca-200 bg-marca-50 p-4 text-sm text-marca-900" role="status">
      <p className="font-medium">
        <span aria-hidden>✓ </span>
        Guardado no histórico{guardado.empresa ? <> de <strong>{guardado.empresa}</strong></> : null}.
      </p>
      <p className="mt-1">Não precisa clicar em nada para salvar. Para ver de novo depois, abra o histórico da conta.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href={guardado.id ? `/conta/historico?abrir=${encodeURIComponent(guardado.id)}` : "/conta/historico"} className="font-semibold underline">
          Ver no histórico →
        </Link>
        <Link href="/conta/painel" className="underline">
          Painel do mês
        </Link>
        <Link href="/conta/pendencias" className="underline">
          Pendências
        </Link>
        <button type="button" onClick={onNova} className="underline">
          Importar outro mês
        </button>
      </div>
    </div>
  );
}

function resumoDoEscopo(e: { empresa: string; periodo: string }): string {
  const empresa = e.empresa === "todas" ? "todas as empresas" : documentoLegivel(e.empresa);
  return `${empresa} · ${e.periodo === "todos" ? "todos os meses enviados" : mesLegivel(e.periodo)}`;
}

/** O que entra na análise e o que ficou de fora, com contagens que batem (T34). */
function Cobertura({
  preparo,
  lidas,
  eventos,
  rejeitadas,
  avisos,
  onEscopo,
  onSomar,
  onRecomecar,
}: {
  preparo: ReturnType<typeof prepararAnalise>;
  lidas: number;
  eventos: number;
  rejeitadas: Rejeitada[];
  avisos: string[];
  onEscopo: (e: Partial<Escopo>) => void;
  onSomar: (f: FileList | null) => void;
  onRecomecar: () => void;
}) {
  const p = preparo;
  const n = p.aceitas.length;
  const porMotivo = new Map<MotivoFora, number>();
  for (const f of p.fora) porMotivo.set(f.motivo, (porMotivo.get(f.motivo) ?? 0) + 1);
  const arquivos = lidas + eventos + rejeitadas.length;

  return (
    <section className="rounded-2xl border border-borda bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {n} {n === 1 ? "nota entra" : "notas entram"} na análise · {p.itens} {p.itens === 1 ? "item" : "itens"}
        </h2>
        <button type="button" onClick={onRecomecar} className="text-sm text-suave underline hover:text-tinta">
          Tirar os arquivos e recomeçar
        </button>
      </div>

      {(p.empresas.length > 1 || p.periodos.length > 1) && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {p.empresas.length > 1 && (
            <div>
              <label htmlFor="escopo-empresa" className="rotulo">
                Empresa que emitiu
              </label>
              <select id="escopo-empresa" className="campo text-sm" value={p.escopo.empresa} onChange={(e) => onEscopo({ empresa: e.target.value })}>
                {p.empresas.map((e) => (
                  <option key={e.doc} value={e.doc}>
                    {documentoLegivel(e.doc)} ({e.notas} {e.notas === 1 ? "nota" : "notas"})
                  </option>
                ))}
                <option value="todas">Todas juntas</option>
              </select>
            </div>
          )}
          {p.periodos.length > 1 && (
            <div>
              <label htmlFor="escopo-periodo" className="rotulo">
                Mês da emissão
              </label>
              <select id="escopo-periodo" className="campo text-sm" value={p.escopo.periodo} onChange={(e) => onEscopo({ periodo: e.target.value })}>
                {p.periodos.map((x) => (
                  <option key={x.periodo} value={x.periodo}>
                    {mesLegivel(x.periodo)} ({x.notas} {x.notas === 1 ? "nota" : "notas"})
                  </option>
                ))}
                <option value="todos">Todos os meses</option>
              </select>
            </div>
          )}
        </div>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-suave">Arquivos enviados</dt>
          <dd className="font-medium">{arquivos}</dd>
        </div>
        <div>
          <dt className="text-xs text-suave">Notas lidas</dt>
          <dd className="font-medium">{lidas}</dd>
        </div>
        <div>
          <dt className="text-xs text-suave">Na análise</dt>
          <dd className="font-medium text-marca-700">{n}</dd>
        </div>
        <div>
          <dt className="text-xs text-suave">Fora da soma</dt>
          <dd className="font-medium">{p.fora.length}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-suave">
        {resumoDoEscopo(p.escopo)}
        {p.datas && ` · emitidas de ${dataBR(p.datas.primeira)} a ${dataBR(p.datas.ultima)}`}
        {eventos > 0 && ` · ${eventos} ${eventos === 1 ? "arquivo de evento" : "arquivos de evento"}`}
        {rejeitadas.length > 0 && ` · ${rejeitadas.length} ${rejeitadas.length === 1 ? "arquivo não lido" : "arquivos não lidos"}`}
      </p>

      {p.parcial && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="note">
          <strong>Cobertura parcial:</strong> {p.motivosParcial.join("; ")}. A soma vai mostrar só as notas incluídas, não o mês completo.
        </p>
      )}

      {p.fora.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-amber-800">
            {p.fora.length} {p.fora.length === 1 ? "nota ficou" : "notas ficaram"} fora da soma (
            {[...porMotivo].map(([m, q]) => nomeDoMotivo(m, q)).join(", ")})
          </summary>
          <ul className="mt-2 space-y-1">
            {p.fora.map((f, k) => (
              <li key={k} className="break-words text-suave">
                <strong className="text-tinta">{f.arquivo}</strong>: {f.explicacao}
              </li>
            ))}
          </ul>
        </details>
      )}
      {rejeitadas.length > 0 && (
        <details className="mt-2 text-sm" open={n === 0}>
          <summary className="cursor-pointer text-amber-800">
            {rejeitadas.length} {rejeitadas.length === 1 ? "arquivo não foi lido" : "arquivos não foram lidos"}
          </summary>
          <ul className="mt-2 space-y-1">
            {rejeitadas.map((r, k) => (
              <li key={k} className="break-words text-suave">
                <strong className="text-tinta">{r.arquivo}</strong>: {r.motivo}
              </li>
            ))}
          </ul>
        </details>
      )}
      {(p.pendencias.length > 0 || p.lacunas.length > 0) && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-amber-800">
            {p.pendencias.length + p.lacunas.length} {p.pendencias.length + p.lacunas.length === 1 ? "ponto para conferir" : "pontos para conferir"}
          </summary>
          <ul className="mt-2 space-y-1 text-suave">
            {p.lacunas.map((l) => (
              <li key={`${l.modelo}-${l.serie}`}>
                <strong className="text-tinta">
                  {l.modelo} série {l.serie || "—"}
                </strong>
                : {l.faltando} {l.faltando === 1 ? "número faltando" : "números faltando"} na sequência (ex.: {l.exemplos.join(", ")}). Pode ser nota não
                enviada, cancelada ou inutilizada.
              </li>
            ))}
            {p.pendencias.map((x, k) => (
              <li key={k} className="break-words">
                <strong className="text-tinta">{x.arquivo}</strong>: {x.explicacao}
              </li>
            ))}
          </ul>
        </details>
      )}
      {avisos.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-amber-800">Avisos da leitura</summary>
          <ul className="mt-2 space-y-1 text-suave">
            {avisos.map((a, k) => (
              <li key={k}>{a}</li>
            ))}
          </ul>
        </details>
      )}
      {p.aceitas.some((x) => x.data < INICIO_COBRANCA) && (
        <p className="mt-3 text-sm text-suave">
          A data de emissão de cada nota fica guardada como está. Para o cenário da reforma, notas de antes de 1º/3/2027 são calculadas com a data de 01/03/2027,
          porque a cobrança da CBS e do IBS só começa nesse dia (decisão do STF de 21/12/2026).
        </p>
      )}

      <label htmlFor="mais-arquivos" className="mt-4 inline-block cursor-pointer text-sm text-marca-700 underline">
        Somar mais arquivos a esta análise
        <input
          id="mais-arquivos"
          type="file"
          accept=".xml,.zip,text/xml,application/xml,application/zip"
          multiple
          className="sr-only"
          onChange={(e) => {
            onSomar(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
    </section>
  );
}

const emReaisCentavos = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
