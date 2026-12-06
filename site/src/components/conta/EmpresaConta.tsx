"use client";

/**
 * Formulário de UMA empresa da conta (T15; várias por conta desde o T55): nome curto, estado,
 * cidade e regime, com CNPJ e razão social opcionais. Serve para cadastrar (empresa = null) e
 * para alterar. RLS: cada conta só lê e grava as próprias empresas.
 */
import { useEffect, useState } from "react";
import { REGIMES, UFS, validarEmpresa } from "@/lib/contas";
import { cnpjLegivel, LIMITE_APELIDO, sugerirApelido, validarApelido, type EmpresaSalva } from "@/lib/empresas";
import { salvarEmpresa } from "@/lib/empresas-navegador";
import { Bloco } from "./PainelConta";

export function FormEmpresa({
  usuarioId,
  empresa,
  pedeApelido,
  aoTerminar,
  aoCancelar,
}: {
  usuarioId: string;
  /** null = cadastrar uma empresa nova */
  empresa: EmpresaSalva | null;
  /** false no modo antigo (banco ainda com uma empresa por conta, sem a coluna apelido) */
  pedeApelido: boolean;
  aoTerminar?: (e: EmpresaSalva) => void;
  aoCancelar?: () => void;
}) {
  const [form, setForm] = useState(() => ({
    apelido: empresa?.apelido ?? "",
    uf: empresa?.uf ?? "SP",
    municipio: empresa?.municipio ?? 0,
    regime: (empresa?.regime ?? "") as string,
    cnpj: empresa?.cnpj ? cnpjLegivel(empresa.cnpj) : "",
    razaoSocial: empresa?.razao_social ?? "",
  }));
  const [municipios, setMunicipios] = useState<[number, string][]>([]);
  const [estado, setEstado] = useState<"pronto" | "salvando" | "salvo">("pronto");
  const [erro, setErro] = useState<string | null>(null);
  const prefixo = empresa ? `emp-${empresa.id}` : "emp-nova";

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
    // Nome curto: se a pessoa deixou em branco e informou a razão social, usamos a razão social.
    const apelido = pedeApelido ? validarApelido(form.apelido || sugerirApelido(form.razaoSocial)) : { apelido: "Minha empresa" };
    if ("erro" in apelido) return setErro(apelido.erro);
    const v = validarEmpresa(form);
    if (typeof v === "string") return setErro(v);
    setErro(null);
    setEstado("salvando");
    const r = await salvarEmpresa(usuarioId, { ...v, apelido: apelido.apelido }, empresa?.id ?? null);
    if (typeof r === "string") {
      setErro(r);
      setEstado("pronto");
      return;
    }
    setEstado("salvo");
    aoTerminar?.(r);
  }

  const mudar = (campo: keyof typeof form, valor: string | number) => {
    setForm({ ...form, [campo]: valor });
    if (estado === "salvo") setEstado("pronto");
  };

  return (
    <Bloco titulo={!pedeApelido ? "Dados da empresa" : empresa ? `Alterar ${empresa.apelido}` : "Cadastrar empresa"}>
      <p className="mt-1 text-sm text-suave">Informe uma vez e não precisa repetir em cada cálculo.</p>
      <form onSubmit={salvar} className="mt-4 space-y-4" noValidate>
        {pedeApelido && (
          <div>
            <label htmlFor={`${prefixo}-apelido`} className="rotulo">
              Nome para reconhecer
            </label>
            <input
              id={`${prefixo}-apelido`}
              className="campo"
              placeholder="Ex.: Padaria do João"
              maxLength={LIMITE_APELIDO}
              value={form.apelido}
              onChange={(e) => mudar("apelido", e.target.value)}
              aria-describedby={`${prefixo}-apelido-ajuda`}
            />
            <p id={`${prefixo}-apelido-ajuda`} className="mt-1 text-xs text-suave">
              Aparece na troca rápida de empresa e no histórico. Só você vê.
            </p>
          </div>
        )}
        <div className="grid grid-cols-[5.5rem_1fr] gap-3">
          <div>
            <label htmlFor={`${prefixo}-uf`} className="rotulo">
              Estado
            </label>
            <select id={`${prefixo}-uf`} className="campo" value={form.uf} onChange={(e) => mudar("uf", e.target.value)}>
              {UFS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${prefixo}-municipio`} className="rotulo">
              Cidade
            </label>
            <select
              id={`${prefixo}-municipio`}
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
          <label htmlFor={`${prefixo}-regime`} className="rotulo">
            Regime de tributação
          </label>
          <select id={`${prefixo}-regime`} className="campo" value={form.regime} onChange={(e) => mudar("regime", e.target.value)}>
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
            <label htmlFor={`${prefixo}-cnpj`} className="rotulo">
              CNPJ <span className="font-normal text-suave">(opcional)</span>
            </label>
            <input
              id={`${prefixo}-cnpj`}
              inputMode="numeric"
              className="campo"
              placeholder="00.000.000/0000-00"
              value={form.cnpj}
              onChange={(e) => mudar("cnpj", e.target.value.slice(0, 18))}
            />
          </div>
          <div>
            <label htmlFor={`${prefixo}-razao`} className="rotulo">
              Razão social <span className="font-normal text-suave">(opcional)</span>
            </label>
            <input id={`${prefixo}-razao`} className="campo" value={form.razaoSocial} onChange={(e) => mudar("razaoSocial", e.target.value.slice(0, 150))} />
          </div>
        </div>
        {erro && <p role="alert" className="bg-red-50 p-3 text-sm text-red-800">{erro}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="botao-primario" disabled={estado === "salvando"}>
            {estado === "salvando" ? "Salvando…" : empresa || !pedeApelido ? "Salvar empresa" : "Cadastrar empresa"}
          </button>
          {aoCancelar && (
            <button type="button" className="text-sm text-suave underline hover:text-tinta" onClick={aoCancelar}>
              Cancelar
            </button>
          )}
          {estado === "salvo" && !aoTerminar && (
            <span className="text-sm text-marca-700" role="status">
              Salvo.
            </span>
          )}
        </div>
      </form>
    </Bloco>
  );
}
