"use client";

/**
 * Troca rápida de empresa (T62): fica no menu da conta, em todas as seções.
 * A empresa escolhida é a que recebe os próximos cálculos e a que o histórico mostra primeiro.
 * Some no modo antigo (banco com uma empresa por conta) e enquanto carrega.
 */
import Link from "next/link";
import { rotuloEmpresa } from "@/lib/empresas";
import { trocarEmpresa, useEmpresas } from "@/lib/empresas-navegador";

export function TrocaEmpresa({ usuarioId }: { usuarioId: string }) {
  const lista = useEmpresas(usuarioId);
  if (lista.carregando || lista.erro || lista.modo === "antigo") return null;
  if (lista.empresas.length === 0) {
    return (
      <p className="border-b border-borda py-3 text-sm">
        <Link href="/conta/empresa" className="text-marca-700 underline">
          Cadastrar a primeira empresa
        </Link>
      </p>
    );
  }
  return (
    <div className="border-b border-borda py-3">
      <label htmlFor="troca-empresa" className="rotulo-secao">
        Empresa em uso
      </label>
      <select
        id="troca-empresa"
        className="campo mt-1 w-full text-sm"
        value={lista.ativa ?? ""}
        onChange={(e) => trocarEmpresa(e.target.value)}
        disabled={lista.empresas.length < 2}
      >
        {lista.empresas.map((e) => (
          <option key={e.id} value={e.id} title={rotuloEmpresa(e)}>
            {e.apelido}
          </option>
        ))}
      </select>
      <Link href="/conta/empresa" className="mt-1 inline-block text-xs text-suave underline hover:text-tinta">
        {lista.empresas.length < 2 ? "Cadastrar outra empresa" : "Gerenciar empresas"}
      </Link>
    </div>
  );
}
