"use client";

/**
 * Cobranças da assinatura (área da conta, 01/12/2026): vencimento, valor, situação e o link
 * da fatura ou do comprovante. A lista vem do Asaas na hora, por GET /api/assinatura;
 * nada disso fica guardado no site.
 */
import { useEffect, useState } from "react";
import type { Cobranca } from "@/lib/assinatura";
import { dataBR, emReais } from "@/lib/formato";
import { cabecalhoLogin } from "@/lib/sessao";
import { Bloco } from "./PainelConta";

export const ASSINATURA_ATUALIZADA = "assinatura-atualizada";

const COR: Record<Cobranca["situacao"], string> = {
  paga: "bg-marca-50 text-marca-800",
  aberta: "bg-fundo text-tinta",
  vencida: "bg-amber-50 text-amber-900",
  estornada: "bg-red-50 text-red-800",
  outra: "bg-fundo text-suave",
};

export function Cobrancas() {
  const [estado, setEstado] = useState<{ lista: Cobranca[] } | "carregando" | "erro">("carregando");

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await fetch("/api/assinatura", { headers: await cabecalhoLogin(), cache: "no-store" });
        const corpo = await r.json();
        if (vivo) setEstado(r.ok && Array.isArray(corpo.cobrancas) ? { lista: corpo.cobrancas } : "erro");
        // O servidor ativou a assinatura conferindo no Asaas: avisa o quadro da assinatura para recarregar.
        if (vivo && corpo.atualizou === true) window.dispatchEvent(new Event(ASSINATURA_ATUALIZADA));
      } catch {
        if (vivo) setEstado("erro");
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  return (
    <Bloco titulo="Cobranças">
      <p className="mt-1 text-sm text-suave">
        As últimas cobranças da assinatura, lidas agora no Asaas (quem processa o pagamento). Recibos e notas ficam no Asaas.
      </p>
      {estado === "carregando" ? (
        <p className="mt-4 text-sm text-suave">Carregando as cobranças…</p>
      ) : estado === "erro" ? (
        <p className="mt-4 bg-red-50 p-3 text-sm text-red-800">Não conseguimos falar com o Asaas agora. Tente de novo em alguns minutos.</p>
      ) : estado.lista.length === 0 ? (
        <p className="mt-4 border border-dashed border-borda p-4 text-center text-sm text-suave">Nenhuma cobrança ainda.</p>
      ) : (
        <ul className="mt-4 divide-y divide-borda border-y border-borda">
          {estado.lista.map((c, i) => (
            <li key={`${c.vencimento}-${i}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium">
                  <span className="font-mono">{emReais(c.valorCentavos / 100)}</span>
                  <span className="text-suave"> · vence {dataBR(c.vencimento)}</span>
                </p>
                {c.pagaEm && (
                  <p className="text-xs text-suave">
                    Paga em {dataBR(c.pagaEm)}
                    {c.forma ? ` com ${c.forma}` : ""}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-0.5 text-xs font-medium ${COR[c.situacao]}`}>{c.rotulo}</span>
                {c.link && (
                  <a href={c.link} target="_blank" rel="noopener noreferrer" className="text-sm text-marca-700 underline">
                    {c.situacao === "paga" ? "Comprovante" : "Pagar"}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Bloco>
  );
}
