"use client";

/**
 * Histórico de cálculos da conta (T18) organizado em linha do tempo por mês (T43).
 * Reabrir mostra o resultado exatamente como saiu na hora, com a versão da calculadora e das
 * alíquotas usadas: nada é recalculado. A soma de cada mês é só a soma dos cálculos guardados.
 * T62: separado por empresa da conta. Abre na empresa em uso; dá para ver todas, mudar um cálculo
 * de empresa e baixar a planilha de uma empresa só. Quem garante que cada conta só vê os próprios
 * cálculos é o banco (RLS); o filtro por empresa é só organização na tela.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { VERSAO_TABELA } from "@/lib/aliquotas";
import { dataBR, emPercentual, emReais } from "@/lib/formato";
import {
  feitoComOutraTabela,
  LIMITE_ANOTACAO,
  linhaDoTempo,
  planilhaDoHistorico,
  cenarioDoHistorico,
  type CalculoSalvo,
  type Detalhe,
  type MesDaLinha,
} from "@/lib/historico";
import { abrirDoHistorico, anotarNoHistorico, apagarDoHistorico, listarHistorico, moverNoHistorico } from "@/lib/historico-navegador";
import { filtrarPorEmpresa, rotuloEmpresa, trechoDeArquivo, type EmpresaSalva, type FiltroEmpresa } from "@/lib/empresas";
import { trocarEmpresa, useEmpresas } from "@/lib/empresas-navegador";
import { useSessao } from "@/lib/sessao";
import { Resultado } from "./Resultado";
import { PrazosDaReforma } from "./PrazosDaReforma";
import { ResultadoLote } from "./ResultadoLote";
import { ComparacaoCenarios } from "./ComparacaoCenarios";
import { compararCenarios, type Cenario } from "@/lib/cenarios";

const reais = (centavos: number) => emReais(centavos / 100);
const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

type Aberto = { id: string; estado: "carregando" | "erro" } | { id: string; estado: "pronto"; detalhe: Detalhe | null };

export function Historico() {
  const sessao = useSessao();
  const usuario = sessao.configurado ? sessao.usuario : null;
  const [lista, setLista] = useState<{ dono: string; itens: CalculoSalvo[]; anotacoes: boolean; porEmpresa: boolean } | { dono: string; erro: true } | null>(null);
  const empresas = useEmpresas(usuario?.id ?? null);
  /** null = acompanha a empresa em uso (troca rápida). */
  const [filtro, setFiltro] = useState<"todas" | "sem-empresa" | null>(null);
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const [apagando, setApagando] = useState<string | null>(null);
  const [erroApagar, setErroApagar] = useState(false);

  useEffect(() => {
    if (!usuario) return;
    let vivo = true;
    listarHistorico().then(
      ({ itens, anotacoes, porEmpresa }) => vivo && setLista({ dono: usuario.id, itens, anotacoes, porEmpresa }),
      () => vivo && setLista({ dono: usuario.id, erro: true }),
    );
    return () => {
      vivo = false;
    };
  }, [usuario]);

  // Link direto para um cálculo (/conta/historico?abrir=<id>), usado por /importar depois de calcular (18/12/2026):
  // mostra todas as empresas, abre o cálculo e rola até ele. Lido uma vez, e o endereço volta a ser /conta/historico.
  useEffect(() => {
    if (!lista || !("itens" in lista)) return;
    const id = new URLSearchParams(window.location.search).get("abrir");
    if (!id) return;
    window.history.replaceState(null, "", window.location.pathname);
    if (!lista.itens.some((c) => c.id === id)) return;
    let vivo = true;
    queueMicrotask(() => {
      if (!vivo) return;
      setFiltro("todas");
      setAberto({ id, estado: "carregando" });
      requestAnimationFrame(() => document.getElementById(`calculo-${id}`)?.scrollIntoView({ block: "start" }));
    });
    abrirDoHistorico(id).then(
      (detalhe) => vivo && setAberto((a) => (a?.id === id ? { id, estado: "pronto", detalhe } : a)),
      () => vivo && setAberto((a) => (a?.id === id ? { id, estado: "erro" } : a)),
    );
    return () => {
      vivo = false;
    };
  }, [lista]);

  if (!sessao.configurado || (!sessao.carregando && !usuario)) {
    return (
      <div className="rounded-3xl border border-borda p-7 text-center">
        <h1 className="text-2xl font-bold">Histórico de cálculos</h1>
        <p className="mt-3 text-sm text-suave">
          {sessao.configurado ? "Entre na sua conta para ver os cálculos guardados." : "As contas abrem em janeiro de 2027."}
        </p>
        <Link href="/entrar" className="botao-primario mt-6 w-full">
          Entrar
        </Link>
      </div>
    );
  }

  const carregada = lista && usuario && lista.dono === usuario.id ? lista : null;
  const itens = carregada && "itens" in carregada ? carregada.itens : null;

  async function abrir(id: string) {
    if (aberto?.id === id) return setAberto(null);
    setAberto({ id, estado: "carregando" });
    try {
      const detalhe = await abrirDoHistorico(id);
      setAberto((a) => (a?.id === id ? { id, estado: "pronto", detalhe } : a));
    } catch {
      setAberto((a) => (a?.id === id ? { id, estado: "erro" } : a));
    }
  }

  async function apagar(id: string) {
    setApagando(id);
    setErroApagar(false);
    try {
      await apagarDoHistorico(id);
      setLista((l) => (l && "itens" in l ? { ...l, itens: l.itens.filter((c) => c.id !== id) } : l));
      if (aberto?.id === id) setAberto(null);
    } catch {
      setErroApagar(true);
    } finally {
      setApagando(null);
    }
  }

  function anotado(id: string, anotacao: string | null) {
    setLista((l) => (l && "itens" in l ? { ...l, itens: l.itens.map((c) => (c.id === id ? { ...c, anotacao } : c)) } : l));
  }

  // T62: só separa por empresa quando o banco já guarda a empresa de cada cálculo e a conta tem empresas.
  const porEmpresa = Boolean(carregada && "porEmpresa" in carregada && carregada.porEmpresa && empresas.modo === "varias" && !empresas.carregando);
  const efetivo: FiltroEmpresa = !porEmpresa ? "todas" : (filtro ?? empresas.ativa ?? "todas");
  const visiveis = itens ? filtrarPorEmpresa(itens, efetivo) : null;
  const semEmpresa = itens?.some((c) => !c.empresa_id) ?? false;
  const nomeDe = (id: string | null | undefined) => empresas.empresas.find((e) => e.id === id);
  const empresaFiltrada = efetivo !== "todas" && efetivo !== "sem-empresa" ? nomeDe(efetivo) : undefined;

  function escolherFiltro(valor: string) {
    if (valor === "todas" || valor === "sem-empresa") return setFiltro(valor);
    trocarEmpresa(valor); // escolher uma empresa aqui também troca a empresa em uso
    setFiltro(null);
  }

  function movido(id: string, empresaId: string | null) {
    setLista((l) => (l && "itens" in l ? { ...l, itens: l.itens.map((c) => (c.id === id ? { ...c, empresa_id: empresaId } : c)) } : l));
  }

  const meses = visiveis ? linhaDoTempo(visiveis) : [];

  function cartao(c: CalculoSalvo, repetido: boolean) {
    const total = c.cbs_centavos + c.ibs_centavos;
    const estaAberto = aberto?.id === c.id;
    return (
      <li key={c.id} id={`calculo-${c.id}`} className="scroll-mt-32 rounded-2xl border border-borda bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-xs text-suave">
              {quando.format(new Date(c.criado_em))} ·{" "}
              <span className="rounded-full bg-marca-50 px-2 py-0.5 font-medium text-marca-800">
                {c.origem === "xml" ? "XML de notas" : "Simulação manual"}
              </span>
              {feitoComOutraTabela(c, VERSAO_TABELA) && (
                <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-900" title="A tabela de alíquotas mudou depois deste cálculo. Os números guardados continuam os da época.">
                  tabela de alíquotas {c.versao_tabela_aliquotas}
                </span>
              )}
              {repetido && <span className="ml-1 rounded-full bg-red-50 px-2 py-0.5 font-medium text-red-800">parece repetido</span>}
              {porEmpresa && efetivo === "todas" && (
                <span className="ml-1 rounded-full bg-fundo px-2 py-0.5 font-medium text-tinta">{nomeDe(c.empresa_id)?.apelido ?? "sem empresa"}</span>
              )}
            </p>
            <p className="mt-1 font-medium">{c.titulo}</p>
            <p className="mt-0.5 text-sm text-suave">
              CBS {reais(c.cbs_centavos)} · IBS {reais(c.ibs_centavos)} · base {reais(c.base_centavos)}
              {c.itens_com_erro > 0 && <span className="text-red-700"> · {c.itens_com_erro} sem cálculo</span>}
            </p>
            {c.periodo_inicio && (
              <p className="mt-0.5 text-xs text-suave">
                Vendas {c.periodo_inicio === c.periodo_fim || !c.periodo_fim ? `de ${dataBR(c.periodo_inicio)}` : `de ${dataBR(c.periodo_inicio)} a ${dataBR(c.periodo_fim)}`}
              </p>
            )}
            {c.anotacao && <p className="mt-1 rounded-lg bg-fundo px-2 py-1 text-sm">📝 {c.anotacao}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-lg font-semibold">{reais(total)}</p>
            {c.base_centavos > 0 && <p className="text-xs text-suave">{emPercentual((total / c.base_centavos) * 100)} da base</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 border-t border-borda px-4 py-2 text-sm">
          <button type="button" className="font-medium text-marca-700 underline" onClick={() => abrir(c.id)} aria-expanded={estaAberto}>
            {estaAberto ? "Fechar" : "Reabrir"}
          </button>
          <button
            type="button"
            className="text-suave underline hover:text-red-700 disabled:opacity-60"
            disabled={apagando === c.id}
            onClick={() => apagar(c.id)}
          >
            {apagando === c.id ? "Apagando…" : "Apagar"}
          </button>
          {carregada && "anotacoes" in carregada && carregada.anotacoes && <Anotar c={c} aoSalvar={anotado} />}
          {porEmpresa && (empresas.empresas.length > 1 || (!c.empresa_id && empresas.empresas.length > 0)) && (
            <MoverEmpresa c={c} empresas={empresas.empresas} aoMover={movido} />
          )}
        </div>
        {estaAberto && aberto && (
          <div className="space-y-4 border-t border-borda bg-fundo p-4">
            <Versoes c={c} />
            {aberto.estado === "carregando" && <p className="text-sm text-suave">Abrindo…</p>}
            {aberto.estado === "erro" && <p className="text-sm text-red-800">Não conseguimos abrir este cálculo agora. Tente de novo.</p>}
            {aberto.estado === "pronto" && (
              <DetalheSalvo detalhe={aberto.detalhe} c={c} outros={(visiveis ?? []).filter((o) => o.origem === "xml" && o.id !== c.id)} />
            )}
          </div>
        )}
      </li>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Histórico de cálculos</h1>
        <p className="mt-2 max-w-2xl text-sm text-suave">
          Cada simulação e cada lote de XML que você calcula logado fica guardado aqui, separado pelo mês das vendas, com a
          versão da calculadora e das alíquotas usadas. Assim dá para comparar meses mesmo depois que as regras mudarem.
        </p>
        {porEmpresa && itens && (
          <div className="mt-4 max-w-md">
            <label htmlFor="historico-empresa" className="rotulo">
              Empresa
            </label>
            <select id="historico-empresa" className="campo" value={efetivo} onChange={(e) => escolherFiltro(e.target.value)}>
              {empresas.empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {rotuloEmpresa(e)}
                </option>
              ))}
              {semEmpresa && <option value="sem-empresa">Cálculos sem empresa</option>}
              <option value="todas">Todas as empresas</option>
            </select>
          </div>
        )}
        {visiveis && visiveis.length > 0 && (
          <button
            type="button"
            className="botao-secundario mt-4"
            onClick={() =>
              baixarHistorico(
                visiveis,
                porEmpresa ? (c) => (nomeDe(c.empresa_id) ? rotuloEmpresa(nomeDe(c.empresa_id)!) : "Sem empresa") : undefined,
                empresaFiltrada ? trechoDeArquivo(empresaFiltrada.apelido) : efetivo === "sem-empresa" ? "sem-empresa" : null,
              )
            }
          >
            {empresaFiltrada ? `Baixar a planilha de ${empresaFiltrada.apelido} (para o contador)` : "Baixar o histórico em planilha (para o contador)"}
          </button>
        )}
      </div>

      <PrazosDaReforma />

      {erroApagar && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">Não conseguimos apagar agora. Tente de novo.</p>}

      {!carregada ? (
        <p className="rounded-2xl border border-borda p-5 text-center text-suave">Carregando o histórico…</p>
      ) : "erro" in carregada ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">Não conseguimos carregar o histórico agora. Recarregue a página.</p>
      ) : carregada.itens.length > 0 && visiveis && visiveis.length === 0 ? (
        <div className="rounded-2xl border border-borda bg-white p-6 text-center">
          <p className="font-medium">
            {empresaFiltrada ? `Nenhum cálculo de ${empresaFiltrada.apelido} ainda` : "Nenhum cálculo aqui"}
          </p>
          <p className="mt-1 text-sm text-suave">
            Os próximos cálculos feitos com esta empresa em uso aparecem aqui. Cálculos de outras empresas continuam em &quot;Todas as empresas&quot;.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/#calculadora" className="botao-secundario">
              Fazer uma simulação
            </Link>
            <Link href="/importar" className="botao-primario">
              Importar notas
            </Link>
          </div>
        </div>
      ) : carregada.itens.length === 0 ? (
        <div className="rounded-2xl border border-borda bg-white p-6 text-center">
          <p className="font-medium">Nenhum cálculo guardado ainda</p>
          <p className="mt-1 text-sm text-suave">
            Faça uma simulação ou importe as notas do mês: o resultado aparece aqui.{" "}
            <Link href="/ajuda/historico" className="underline hover:text-tinta">Como funciona o histórico</Link>
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/#calculadora" className="botao-secundario">
              Fazer uma simulação
            </Link>
            <Link href="/importar" className="botao-primario">
              Importar notas
            </Link>
          </div>
        </div>
      ) : (
        <ol className="space-y-8" aria-label="Linha do tempo por mês">
          {meses.map((m) => (
            <li key={m.mes}>
              <CabecalhoDoMes m={m} />
              <ul className="mt-3 space-y-3">{m.calculos.map((c) => cartao(c, m.possiveis_repetidos.includes(c.id)))}</ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Versoes({ c }: { c: CalculoSalvo }) {
  return (
    <dl className="grid gap-2 rounded-xl border border-borda bg-white p-3 text-xs sm:grid-cols-3">
      <div>
        <dt className="text-suave">Calculadora da Receita</dt>
        <dd className="font-medium">versão {c.versao_motor}</dd>
      </div>
      <div>
        <dt className="text-suave">Tabelas da calculadora</dt>
        <dd className="font-medium">{c.versao_tabela_motor}</dd>
      </div>
      <div>
        <dt className="text-suave">Nossa tabela de alíquotas</dt>
        <dd className="font-medium">{c.versao_tabela_aliquotas}</dd>
      </div>
    </dl>
  );
}

function DetalheSalvo({ detalhe, c, outros }: { detalhe: Detalhe | null; c: CalculoSalvo; outros: CalculoSalvo[] }) {
  if (!detalhe) {
    return (
      <p className="text-sm text-suave">
        Este lote era grande demais para guardar item a item. Ficaram guardados os totais acima e as versões usadas.
      </p>
    );
  }
  if (detalhe.tipo === "manual") {
    return <Resultado resultado={detalhe.resultado} descricao={detalhe.descricao} cidade={detalhe.cidade} />;
  }
  const lote = (
    <ResultadoLote
      resultado={{
        notas: detalhe.notas,
        versaoMotor: c.versao_motor,
        versaoTabelaMotor: c.versao_tabela_motor,
        versaoTabelaAliquotas: c.versao_tabela_aliquotas,
        premissas: detalhe.premissas,
      }}
      notas={detalhe.lidas}
      cobertura={detalhe.cobertura}
    />
  );
  return (
    <div className="space-y-4">
      {lote}
      {outros.length > 0 && <CompararSalvos atual={cenarioDoHistorico(c, detalhe)} outros={outros} />}
    </div>
  );
}

/**
 * T36: compara este cálculo com outro do histórico (por exemplo, o mesmo mês com outra versão
 * da calculadora ou outras classificações). Só lê os dois resultados guardados: nada é recalculado.
 */
function CompararSalvos({ atual, outros }: { atual: Cenario; outros: CalculoSalvo[] }) {
  const [escolhido, setEscolhido] = useState("");
  const [estado, setEstado] = useState<{ id: string; cenario: Cenario | null; erro?: boolean } | null>(null);

  async function escolher(id: string) {
    setEscolhido(id);
    if (!id) return setEstado(null);
    const c = outros.find((o) => o.id === id)!;
    setEstado({ id, cenario: null });
    try {
      const d = await abrirDoHistorico(id);
      setEstado({ id, cenario: d && d.tipo === "xml" ? cenarioDoHistorico(c, d) : null, erro: !d || d.tipo !== "xml" });
    } catch {
      setEstado({ id, cenario: null, erro: true });
    }
  }

  const comparacao = estado?.cenario ? compararCenarios(estado.cenario, atual) : null;
  return (
    <div className="rounded-2xl border border-borda bg-white p-4 text-sm">
      <label className="font-medium" htmlFor={`comparar-${atual.calculadoEm}`}>
        Comparar com outro cálculo do histórico
      </label>
      <select id={`comparar-${atual.calculadoEm}`} className="campo mt-2 w-full text-sm" value={escolhido} onChange={(e) => escolher(e.target.value)}>
        <option value="">Escolha um cálculo</option>
        {outros.map((o) => (
          <option key={o.id} value={o.id}>
            {quando.format(new Date(o.criado_em))} · {o.titulo}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-suave">O escolhido é o original; este é o atual. Diferença = atual − original. Os dois continuam guardados como estavam.</p>
      {estado && !estado.cenario && !estado.erro && <p className="mt-2 text-suave">Abrindo…</p>}
      {estado?.erro && <p className="mt-2 text-red-800">Esse cálculo não guardou os itens (lote grande demais), então não dá para comparar item a item.</p>}
      {comparacao && (
        <div className="mt-3">
          <ComparacaoCenarios comparacao={comparacao} opcoes={[comparacao.original.nome]} escolhida={0} onEscolher={() => {}} />
        </div>
      )}
    </div>
  );
}

function CabecalhoDoMes({ m }: { m: MesDaLinha }) {
  const total = m.cbs_centavos + m.ibs_centavos;
  const n = m.calculos.length;
  return (
    <div className="border-b border-tinta pb-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold first-letter:uppercase">{m.rotulo}</h2>
        <p className="text-sm">
          <span className="text-suave">
            {n} {n === 1 ? "cálculo" : "cálculos"} · soma CBS {reais(m.cbs_centavos)} + IBS {reais(m.ibs_centavos)} ={" "}
          </span>
          <span className="font-semibold">{reais(total)}</span>
        </p>
      </div>
      <ul className="mt-1 space-y-0.5 text-xs text-suave">
        <li>A soma junta os cálculos guardados deste mês, como foram feitos. Não é a apuração oficial do mês.</li>
        {m.possiveis_repetidos.length > 0 && (
          <li className="text-red-800">Há cálculos que parecem repetidos (mesmo título e mesmos valores): eles entram duas vezes na soma. Apague o que sobrar.</li>
        )}
        {m.versoes_aliquotas.length > 1 && <li>Neste mês há cálculos feitos com tabelas de alíquotas diferentes ({m.versoes_aliquotas.join(", ")}).</li>}
        {m.algum_com_varios_meses && <li>Algum lote tem notas de mais de um mês; ele aparece no mês da primeira nota.</li>}
        {m.algum_pela_data_do_calculo && <li>Algum cálculo antigo não guardou a data das vendas; ele aparece no mês em que foi feito.</li>}
        {m.itens_com_erro > 0 && <li>{m.itens_com_erro} {m.itens_com_erro === 1 ? "item ficou" : "itens ficaram"} sem cálculo e não {m.itens_com_erro === 1 ? "entra" : "entram"} na soma.</li>}
      </ul>
    </div>
  );
}

function Anotar({ c, aoSalvar }: { c: CalculoSalvo; aoSalvar: (id: string, anotacao: string | null) => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(c.anotacao ?? "");
  const [estado, setEstado] = useState<"parado" | "salvando" | "erro">("parado");
  const campo = `anotacao-${c.id}`;

  if (!editando) {
    return (
      <button type="button" className="text-suave underline hover:text-tinta" onClick={() => (setTexto(c.anotacao ?? ""), setEditando(true))}>
        {c.anotacao ? "Editar anotação" : "Anotar"}
      </button>
    );
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("salvando");
    try {
      aoSalvar(c.id, await anotarNoHistorico(c.id, texto));
      setEstado("parado");
      setEditando(false);
    } catch {
      setEstado("erro");
    }
  }

  return (
    <form onSubmit={salvar} className="w-full space-y-2">
      <label htmlFor={campo} className="block text-xs text-suave">
        Anotação só sua (ex.: &quot;enviado ao contador em 05/02&quot;). Não escreva CPF, nomes de clientes nem senhas.
      </label>
      <textarea
        id={campo}
        className="w-full rounded-lg border border-borda p-2 text-sm"
        rows={2}
        maxLength={LIMITE_ANOTACAO}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        aria-describedby={estado === "erro" ? `${campo}-erro` : undefined}
      />
      {estado === "erro" && (
        <p id={`${campo}-erro`} className="text-xs text-red-800">
          Não conseguimos salvar a anotação agora. Tente de novo.
        </p>
      )}
      <div className="flex gap-3">
        <button type="submit" className="font-medium text-marca-700 underline disabled:opacity-60" disabled={estado === "salvando"}>
          {estado === "salvando" ? "Salvando…" : "Salvar anotação"}
        </button>
        <button type="button" className="text-suave underline" onClick={() => setEditando(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

/**
 * T62: muda o cálculo de empresa (por exemplo, os antigos que ficaram sem empresa).
 * O banco só aceita empresa da mesma conta e só deixa mudar esta coluna (e a anotação).
 */
function MoverEmpresa({ c, empresas, aoMover }: { c: CalculoSalvo; empresas: EmpresaSalva[]; aoMover: (id: string, empresaId: string | null) => void }) {
  const [estado, setEstado] = useState<"parado" | "movendo" | "erro">("parado");
  const campo = `mover-${c.id}`;

  async function mover(valor: string) {
    if (valor === (c.empresa_id ?? "")) return;
    setEstado("movendo");
    try {
      await moverNoHistorico(c.id, valor || null);
      aoMover(c.id, valor || null);
      setEstado("parado");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <label htmlFor={campo} className="text-suave">
        Empresa:
      </label>
      <select
        id={campo}
        className="max-w-[12rem] rounded border border-borda bg-white px-1 py-0.5 text-sm"
        value={c.empresa_id ?? ""}
        disabled={estado === "movendo"}
        onChange={(e) => mover(e.target.value)}
      >
        {!c.empresa_id && <option value="">Sem empresa</option>}
        {empresas.map((e) => (
          <option key={e.id} value={e.id}>
            {e.apelido}
          </option>
        ))}
      </select>
      {estado === "erro" && <span className="text-xs text-red-800">Não deu para mudar. Tente de novo.</span>}
    </span>
  );
}

function baixarHistorico(itens: CalculoSalvo[], empresaDe?: (c: CalculoSalvo) => string, trecho?: string | null) {
  const url = URL.createObjectURL(new Blob([planilhaDoHistorico(itens, empresaDe)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `historico-calculos-${trecho ? `${trecho}-` : ""}${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
