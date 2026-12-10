"use client";

import { useState } from "react";

/** Caixa com um endereço e o botão "Copiar" (T66: endereço do conector de IA). */
export function CopiarEndereco({ endereco, rotulo = "Endereço do conector" }: { endereco: string; rotulo?: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(endereco);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // Navegador sem permissão de área de transferência: o texto continua selecionável.
    }
  }

  return (
    <div className="border border-tinta bg-white">
      <p className="border-b border-tinta px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-suave">{rotulo}</p>
      <div className="flex items-stretch">
        <code className="min-w-0 flex-1 select-all break-all px-3 py-3 font-mono text-sm sm:text-[15px]">{endereco}</code>
        <button
          type="button"
          onClick={copiar}
          className="shrink-0 border-l border-tinta bg-tinta px-4 text-sm font-medium text-papel hover:bg-tinta/85"
          aria-live="polite"
        >
          {copiado ? "Copiado!" : "Copiar"}
        </button>
      </div>
    </div>
  );
}
