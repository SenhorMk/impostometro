"use client";

/**
 * Dados da empresa na conta (T15): estado, cidade e regime, com CNPJ e razão social opcionais.
 * Uma empresa por conta (tabela empresas, chave = usuario_id). RLS: cada conta só lê e grava a sua.
 */
import { useEffect, useState } from "react";
import { REGIMES, UFS, validarEmpresa, type Empresa } from "@/lib/contas";
import { supabase } from "@/lib/supabase-navegador";
import { Bloco } from "./PainelConta";

export function FormEmpresa({ usuarioId }: { usuarioId: string }) {
  const [form, setForm] = useState({ uf: "SP", municipio: 0, regime: "", cnpj: "", razaoSocial: "" });
  const [municipios, setMunicipios] = useState<[number, string][]>([]);
  const [estado, setEstado] = useState<"carregando" | "pronto" | "salvando" | "salvo">("carregando");
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    supabase()!
      .from("empresas")
      .select("uf, municipio, regime, cnpj, razao_social")
      .eq("usuario_id", usuarioId)
      .maybeSingle()
      .then(({ data }) => {
        const e = data as Empresa | null;
        if (e) setForm({ uf: e.uf, municipio: e.municipio, regime: e.regime, cnpj: e.cnpj ?? "", razaoSocial: e.razao_social ?? "" });
        setEstado("pronto");
      });
  }, [usuarioId]);

  useEffect(() => {
    let vivo = true;
    fetch(`/api/municipios?uf=${form.uf}`)
      .then((r) => r.json())
      .then((lista: [number, string][]) => {
        if (!vivo) return;
        setMunicipios(lista);
        setForm((f) => (lista.some(([c]) => c === f.municipio) ? f : { ...f, municipio: 0 }));
      })
      .catch(() => vivo && setMunicipios([]));
    return () => {
      vivo = false;
    };
  }, [form.uf]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const v = validarEmpresa(form);
    if (typeof v === "string") return setErro(v);
    setErro(null);
    setEstado("salvando");
    const { error } = await supabase()!
      .from("empresas")
      .upsert({ usuario_id: usuarioId, ...v, atualizado_em: new Date().toISOString() });
    if (error) {
      setErro("Não conseguimos salvar. Tente de novo.");
      setEstado("pronto");
    } else setEstado("salvo");
  }

  const mudar = (campo: keyof typeof form, valor: string | number) => {
    setForm({ ...form, [campo]: valor });
    if (estado === "salvo") setEstado("pronto");
  };

  return (
    <Bloco titulo="Dados da empresa">
      <p className="mt-1 text-sm text-suave">Informe uma vez e não precisa repetir em cada cálculo.</p>
      {estado === "carregando" ? (
        <p className="mt-4 text-sm text-suave">Carregando…</p>
      ) : (
        <form onSubmit={salvar} className="mt-4 space-y-4" noValidate>
          <div className="grid grid-cols-[5.5rem_1fr] gap-3">
            <div>
              <label htmlFor="emp-uf" className="rotulo">
                Estado
              </label>
              <select id="emp-uf" className="campo" value={form.uf} onChange={(e) => mudar("uf", e.target.value)}>
                {UFS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="emp-municipio" className="rotulo">
                Cidade
              </label>
              <select
                id="emp-municipio"
                className="campo"
                value={form.municipio}
                onChange={(e) => mudar("municipio", Number(e.target.value))}
                disabled={municipios.length === 0}
              >
                <option value={0}>Escolha a cidade</option>
                {municipios.map(([c, n]) => (
                  <option key={c} value={c}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="emp-regime" className="rotulo">
              Regime de tributação
            </label>
            <select id="emp-regime" className="campo" value={form.regime} onChange={(e) => mudar("regime", e.target.value)}>
              <option value="">Escolha o regime</option>
              {REGIMES.map((r) => (
                <option key={r.valor} value={r.valor}>
                  {r.nome}
                </option>
              ))}
            </select>
            {form.regime !== "" && form.regime !== "regular" && (
              <p className="mt-1.5 text-xs text-suave">
                Por enquanto os cálculos seguem o regime regular. A calculadora oficial ainda não cobre todo o Simples Nacional.
              </p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="emp-cnpj" className="rotulo">
                CNPJ <span className="font-normal text-suave">(opcional)</span>
              </label>
              <input
                id="emp-cnpj"
                inputMode="numeric"
                className="campo"
                placeholder="00.000.000/0000-00"
                value={form.cnpj}
                onChange={(e) => mudar("cnpj", e.target.value.slice(0, 18))}
              />
            </div>
            <div>
              <label htmlFor="emp-razao" className="rotulo">
                Razão social <span className="font-normal text-suave">(opcional)</span>
              </label>
              <input id="emp-razao" className="campo" value={form.razaoSocial} onChange={(e) => mudar("razaoSocial", e.target.value.slice(0, 150))} />
            </div>
          </div>
          {erro && <p role="alert" className="bg-red-50 p-3 text-sm text-red-800">{erro}</p>}
          <div className="flex items-center gap-3">
            <button type="submit" className="botao-primario" disabled={estado === "salvando"}>
              {estado === "salvando" ? "Salvando…" : "Salvar empresa"}
            </button>
            {estado === "salvo" && (
              <span className="text-sm text-marca-700" role="status">
                Salvo.
              </span>
            )}
          </div>
        </form>
      )}
    </Bloco>
  );
}
