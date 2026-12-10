"use client";

/**
 * Pendências e aprovações (T69), em Minha conta.
 *  - Pedidos do assistente de IA: a pessoa aprova ou recusa (rota /api/conta/aprovacoes). Ler os
 *    pedidos é direto no banco com a sessão (RLS, só a própria conta).
 *  - Pendências: a mesma lista que o assistente recebe (rota /api/conta/pendencias).
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { COLUNAS_APROVACAO, EXPLICACAO_SITUACAO_APROVACAO, situacaoAgora, TITULO_ACAO, type AprovacaoSalva, type Situacao } from "@/lib/aprovacoes";
import { cabecalhoLogin } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";
import { Bloco, TituloSecao } from "./PainelConta";

type Pendencia = { empresa: string; prioridade: "alta" | "media" | "baixa"; tipo: string; titulo: string; quantidade: number; exemplos: string[]; comoResolver: string; ondeResolver: string };
type RespostaPendencias = { ok: true; resumo: string; pendencias: Pendencia[]; filtro: { periodo: string }; avisos: string[] } | { ok?: false; erro?: string | { mensagem: string } };

const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const ROTULO_PRIORIDADE = { alta: "Prioridade alta", media: "Conferir", baixa: "Informação" } as const;
const COR_PRIORIDADE = { alta: "border-red-300 bg-red-50 text-red-800", media: "border-amber-300 bg-amber-50 text-amber-900", baixa: "border-borda bg-papel text-suave" } as const;
const ROTULO_SITUACAO: Record<Situacao, string> = { pendente: "Esperando você", aprovada: "Aprovado", recusada: "Recusado", vencida: "Venceu", falhou: "Não deu certo" };

/** Caminho do site a partir do endereço completo (os links ficam dentro do site). */
const caminho = (url: string) => {
  try {
    return new URL(url).pathname;
  } catch {
    return "/conta";
  }
};

export function PendenciasEAprovacoes() {
  const [pedidos, setPedidos] = useState<AprovacaoSalva[] | null | "sem-banco">(null);
  const [pendencias, setPendencias] = useState<RespostaPendencias | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const carregar = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [p, r] = await Promise.all([
      sb.from("aprovacoes_assistente").select(COLUNAS_APROVACAO).order("criada_em", { ascending: false }).limit(30),
      fetch("/api/conta/pendencias", { headers: await cabecalhoLogin() })
        .then((x) => x.json())
        .catch(() => ({ ok: false, erro: "Não deu para carregar as pendências." })),
    ]);
    setPedidos(p.error ? "sem-banco" : ((p.data ?? []) as AprovacaoSalva[]));
    setPendencias(r as RespostaPendencias);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega do Supabase ao abrir
    void carregar();
  }, [carregar]);

  async function decidir(a: AprovacaoSalva, decisao: "aprovar" | "recusar") {
    if (decisao === "aprovar" && a.acao === "apagar_calculo" && !window.confirm(`Apagar de vez? ${a.resumo}`)) return;
    setOcupado(a.id);
    setAviso(null);
    try {
      const r = await fetch("/api/conta/aprovacoes", { method: "POST", headers: { "Content-Type": "application/json", ...(await cabecalhoLogin()) }, body: JSON.stringify({ id: a.id, decisao }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.erro ?? "Não deu para decidir agora.");
      setAviso({ ok: true, texto: decisao === "aprovar" ? (a.acao === "guardar_importacao" ? "Aprovado: as notas foram guardadas no histórico." : "Aprovado: o cálculo foi apagado.") : "Recusado. Nada foi feito." });
    } catch (falha) {
      setAviso({ ok: false, texto: falha instanceof Error ? falha.message : "Não deu para decidir agora." });
    } finally {
      setOcupado(null);
      void carregar();
    }
  }

  const lista = Array.isArray(pedidos) ? pedidos.map((p) => ({ ...p, situacao: situacaoAgora(p) })) : [];
  const esperando = lista.filter((p) => p.situacao === "pendente");
  const decididos = lista.filter((p) => p.situacao !== "pendente").slice(0, 10);
  const erroPendencias = pendencias && !pendencias.ok ? (typeof pendencias.erro === "string" ? pendencias.erro : (pendencias.erro?.mensagem ?? "Não deu para carregar as pendências.")) : null;

  return (
    <div className="space-y-6">
      <TituloSecao titulo="Pendências e aprovações">
        O que falta resolver nas suas empresas e o que o seu assistente de IA pediu para fazer. Nada que mude a sua conta acontece sem você aprovar aqui.
      </TituloSecao>

      <Bloco titulo="Pedidos do assistente de IA">
        {pedidos === null && <p className="mt-2 text-sm text-suave">Carregando…</p>}
        {pedidos === "sem-banco" && <p className="mt-2 text-sm text-suave">Os pedidos de aprovação estão sendo ligados. Volte em breve.</p>}
        {Array.isArray(pedidos) && esperando.length === 0 && (
          <p className="mt-2 text-sm text-suave">
            Nenhum pedido esperando. Quando o Claude ou o ChatGPT conectado à sua conta quiser guardar notas ou apagar um cálculo, o pedido aparece aqui.{" "}
            <Link href="/ia" className="underline">
              Como conectar
            </Link>
          </p>
        )}
        {esperando.length > 0 && (
          <ul className="mt-3 space-y-3">
            {esperando.map((a) => (
              <li key={a.id} className="border border-amber-300 bg-amber-50 p-4 text-sm">
                <p className="font-semibold text-amber-900">{TITULO_ACAO[a.acao]}</p>
                <p className="mt-1 break-words">{a.resumo}</p>
                <p className="mt-1 text-xs text-suave">
                  Pedido em {quando.format(new Date(a.criada_em))} · vence em {quando.format(new Date(a.vence_em))}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="botao-primario" disabled={ocupado !== null} onClick={() => decidir(a, "aprovar")}>
                    {ocupado === a.id ? "Fazendo…" : "Aprovar"}
                  </button>
                  <button type="button" className="botao-secundario" disabled={ocupado !== null} onClick={() => decidir(a, "recusar")}>
                    Recusar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {aviso && (
          <p className={`mt-3 text-sm ${aviso.ok ? "text-marca-700" : "text-red-700"}`} role="status">
            {aviso.texto}
          </p>
        )}
        {decididos.length > 0 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-suave">Decididos recentemente ({decididos.length})</summary>
            <ul className="mt-2 divide-y divide-borda border border-borda">
              {decididos.map((a) => (
                <li key={a.id} className="p-3">
                  <p>
                    <span className="font-medium">{ROTULO_SITUACAO[a.situacao]}</span> · {TITULO_ACAO[a.acao]}
                  </p>
                  <p className="break-words text-suave">{a.resumo}</p>
                  <p className="text-xs text-suave">
                    {a.decidida_em ? `Decidido em ${quando.format(new Date(a.decidida_em))}. ` : ""}
                    {a.motivo ?? EXPLICACAO_SITUACAO_APROVACAO[a.situacao]}
                  </p>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Bloco>

      <Bloco titulo="O que falta resolver">
        {pendencias === null && <p className="mt-2 text-sm text-suave">Conferindo o histórico…</p>}
        {erroPendencias && <p className="mt-2 text-sm text-red-700">{erroPendencias}</p>}
        {pendencias?.ok && (
          <>
            <p className="mt-1 text-sm text-suave">
              {pendencias.resumo} Período: {pendencias.filtro.periodo}. A lista é refeita a cada visita: o que você resolve some sozinho.
            </p>
            {pendencias.pendencias.length > 0 && (
              <ul className="mt-3 space-y-3">
                {pendencias.pendencias
                  .filter((p) => p.tipo !== "aprovacao_esperando")
                  .map((p, i) => (
                    <li key={`${p.tipo}-${i}`} className="border border-borda p-4 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`border px-2 py-0.5 text-xs font-medium ${COR_PRIORIDADE[p.prioridade]}`}>{ROTULO_PRIORIDADE[p.prioridade]}</span>
                        <span className="text-xs text-suave">{p.empresa}</span>
                      </div>
                      <p className="mt-2 font-medium">
                        {p.titulo} <span className="font-normal text-suave">({p.quantidade})</span>
                      </p>
                      {p.exemplos.length > 0 && (
                        <ul className="mt-1 list-disc pl-5 text-suave">
                          {p.exemplos.slice(0, 3).map((x) => (
                            <li key={x} className="break-words">
                              {x}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="mt-2">{p.comoResolver}</p>
                      <Link href={caminho(p.ondeResolver)} className="mt-2 inline-block underline">
                        Resolver
                      </Link>
                    </li>
                  ))}
              </ul>
            )}
            {pendencias.avisos.length > 0 && (
              <ul className="mt-3 text-xs text-suave">
                {pendencias.avisos.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </Bloco>
    </div>
  );
}
