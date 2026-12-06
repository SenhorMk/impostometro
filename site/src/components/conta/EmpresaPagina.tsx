"use client";

/**
 * Página Empresas da conta (T15; várias por conta desde o T60).
 * Lista as empresas (por exemplo, os clientes de um contador), com a troca rápida, cadastrar,
 * alterar e apagar. Apagar uma empresa apaga os cálculos guardados dela: avisamos antes, com a contagem.
 */
import { useState } from "react";
import { REGIMES } from "@/lib/contas";
import { rotuloEmpresa, TETO_EMPRESAS, type EmpresaSalva } from "@/lib/empresas";
import { apagarEmpresa, contarCalculosDaEmpresa, trocarEmpresa, useEmpresas } from "@/lib/empresas-navegador";
import { FormEmpresa } from "./EmpresaConta";
import { Bloco, TituloSecao, useConta } from "./PainelConta";

type Editando = { tipo: "nova" } | { tipo: "alterar"; id: string } | null;
type Apagando = { id: string; calculos: number | null; estado: "perguntando" | "apagando" | "erro" } | null;

export function EmpresaConta() {
  const { usuario } = useConta();
  const lista = useEmpresas(usuario.id);
  const [editando, setEditando] = useState<Editando>(null);
  const [apagando, setApagando] = useState<Apagando>(null);
  const varias = lista.modo === "varias";

  async function perguntarApagar(e: EmpresaSalva) {
    setEditando(null);
    setApagando({ id: e.id, calculos: null, estado: "perguntando" });
    const n = varias ? await contarCalculosDaEmpresa(e.id) : null;
    setApagando((a) => (a?.id === e.id ? { ...a, calculos: n } : a));
  }

  async function confirmarApagar(id: string) {
    setApagando((a) => (a ? { ...a, estado: "apagando" } : a));
    const ok = await apagarEmpresa(usuario.id, id);
    setApagando((a) => (ok ? null : a ? { ...a, estado: "erro" } : a));
  }

  return (
    <div className="space-y-6">
      <TituloSecao titulo={varias ? "Empresas" : "Empresa"}>
        {varias
          ? "Cadastre uma ou várias empresas (por exemplo, os seus clientes) e troque entre elas num clique. Cada uma tem o próprio histórico e os próprios relatórios."
          : "A cidade e o regime entram sozinhos nos cálculos. CNPJ e razão social são opcionais e só aparecem nos seus relatórios."}
      </TituloSecao>

      {lista.carregando ? (
        <p className="border border-borda bg-white p-5 text-sm text-suave" role="status">
          Carregando…
        </p>
      ) : lista.erro ? (
        <p className="bg-red-50 p-4 text-sm text-red-800" role="alert">
          Não conseguimos carregar as empresas agora. Recarregue a página.
        </p>
      ) : !varias ? (
        // Banco ainda com uma empresa por conta (SQL do T60 pendente): o formulário de antes.
        <FormEmpresa key={lista.empresas[0]?.id ?? "nova"} usuarioId={usuario.id} empresa={lista.empresas[0] ?? null} pedeApelido={false} />
      ) : (
        <>
          {lista.empresas.length > 0 && (
            <Bloco titulo={`Suas empresas (${lista.empresas.length})`}>
              <ul className="mt-3 divide-y divide-borda border-y border-borda">
                {lista.empresas.map((e) => {
                  const ativa = e.id === lista.ativa;
                  const regime = REGIMES.find((r) => r.valor === e.regime)?.nome ?? e.regime;
                  return (
                    <li key={e.id} className="py-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium">
                            {rotuloEmpresa(e)}
                            {ativa && <span className="ml-2 bg-marca-50 px-2 py-0.5 text-xs font-medium text-marca-800">em uso</span>}
                          </p>
                          <p className="mt-0.5 text-xs text-suave">
                            {e.uf} · {regime}
                            {e.razao_social && e.razao_social !== e.apelido ? ` · ${e.razao_social}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm">
                          {!ativa && (
                            <button type="button" className="font-medium text-marca-700 underline" onClick={() => trocarEmpresa(e.id)}>
                              Usar esta
                            </button>
                          )}
                          <button
                            type="button"
                            className="text-suave underline hover:text-tinta"
                            onClick={() => (setApagando(null), setEditando({ tipo: "alterar", id: e.id }))}
                          >
                            Alterar
                          </button>
                          <button type="button" className="text-suave underline hover:text-red-700" onClick={() => perguntarApagar(e)}>
                            Apagar
                          </button>
                        </div>
                      </div>
                      {apagando?.id === e.id && (
                        <div className="mt-3 border border-red-300 bg-red-50 p-4 text-sm text-red-900" role="alertdialog" aria-label={`Apagar ${e.apelido}`}>
                          <p>
                            Apagar <strong>{e.apelido}</strong>
                            {apagando.calculos === null
                              ? " e os cálculos guardados dela"
                              : apagando.calculos === 0
                                ? " (nenhum cálculo guardado)"
                                : ` e ${apagando.calculos === 1 ? "o cálculo guardado" : `os ${apagando.calculos} cálculos guardados`} dela`}
                            ? Isso não tem volta. Se quiser guardar, baixe antes a planilha no Histórico.
                          </p>
                          {apagando.estado === "erro" && <p className="mt-2 font-medium">Não conseguimos apagar agora. Tente de novo.</p>}
                          <div className="mt-3 flex flex-wrap gap-4">
                            <button
                              type="button"
                              className="bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-60"
                              disabled={apagando.estado === "apagando"}
                              onClick={() => confirmarApagar(e.id)}
                            >
                              {apagando.estado === "apagando" ? "Apagando…" : "Apagar de vez"}
                            </button>
                            <button type="button" className="underline" onClick={() => setApagando(null)}>
                              Manter
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Bloco>
          )}

          {editando?.tipo === "alterar" && lista.empresas.some((e) => e.id === editando.id) ? (
            <FormEmpresa
              key={editando.id}
              usuarioId={usuario.id}
              empresa={lista.empresas.find((e) => e.id === editando.id)!}
              pedeApelido
              aoTerminar={() => setEditando(null)}
              aoCancelar={() => setEditando(null)}
            />
          ) : editando?.tipo === "nova" || lista.empresas.length === 0 ? (
            <FormEmpresa
              key="nova"
              usuarioId={usuario.id}
              empresa={null}
              pedeApelido
              aoTerminar={() => setEditando(null)}
              aoCancelar={lista.empresas.length > 0 ? () => setEditando(null) : undefined}
            />
          ) : lista.empresas.length < TETO_EMPRESAS ? (
            <button type="button" className="botao-secundario" onClick={() => (setApagando(null), setEditando({ tipo: "nova" }))}>
              + Cadastrar outra empresa
            </button>
          ) : (
            <p className="text-sm text-suave">A conta chegou a {TETO_EMPRESAS} empresas. Apague uma que não usa mais para cadastrar outra.</p>
          )}
        </>
      )}

      <Bloco titulo="Por que pedimos isso">
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-suave">
          <li>A cidade define o IBS municipal e estadual de cada venda.</li>
          <li>O regime avisa quando a calculadora oficial ainda não cobre o seu caso (Simples Nacional e MEI).</li>
          <li>Com o CNPJ, a importação de notas reconhece sozinha de qual empresa são as notas.</li>
          <li>Nada disso é compartilhado. Cada conta só vê as próprias empresas. Você pode mudar ou apagar quando quiser.</li>
        </ul>
      </Bloco>
    </div>
  );
}
