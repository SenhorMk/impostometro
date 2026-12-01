"use client";

/**
 * Apagar a conta (T13, LGPD art. 18, VI): cancela a assinatura no Asaas e apaga tudo de uma vez
 * (apagar_minha_conta no banco; as tabelas têm on delete cascade).
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EstadoAcesso } from "@/lib/acesso-cliente";
import { limparNavegadorDaConta } from "@/lib/lgpd-navegador";
import { cabecalhoLogin } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";

export function ApagarConta({ acesso, usuarioId }: { acesso: EstadoAcesso | null; usuarioId: string }) {
  const router = useRouter();
  const [confirmacao, setConfirmacao] = useState("");
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function apagar() {
    setApagando(true);
    const sb = supabase()!;
    // T14: antes de apagar, encerra a assinatura no Asaas para não haver cobranças futuras.
    // T37: vale em qualquer modo. Se o cancelamento estiver fora do ar e houver assinatura viva, não apaga.
    if (acesso?.cancelamentoDisponivel) {
      const r = await fetch("/api/assinatura", { method: "DELETE", headers: await cabecalhoLogin() });
      if (!r.ok) {
        setErro("Não conseguimos cancelar a assinatura antes de apagar a conta. Tente de novo.");
        setApagando(false);
        return;
      }
    } else {
      const { data, error } = await sb.from("assinaturas").select("status, asaas_assinatura_id, link_pagamento").eq("usuario_id", usuarioId).maybeSingle();
      // "cancelada" com link = voltou a assinar e a cobrança nova ainda está aberta no Asaas.
      if (error || (data?.asaas_assinatura_id && (data.status !== "cancelada" || data.link_pagamento))) {
        setErro("Não conseguimos cancelar a sua assinatura agora, então a conta não foi apagada. Tente mais tarde ou fale com a gente.");
        setApagando(false);
        return;
      }
    }
    const { error } = await sb.rpc("apagar_minha_conta");
    if (error) {
      setErro("Não conseguimos apagar a conta agora. Tente de novo ou fale com a gente.");
      setApagando(false);
      return;
    }
    limparNavegadorDaConta();
    await sb.auth.signOut({ scope: "local" });
    router.push("/?conta=apagada");
  }

  return (
    <details className="border border-red-300 bg-white p-5 text-sm sm:p-6">
      <summary className="cursor-pointer text-lg font-semibold text-red-800">Apagar minha conta</summary>
      <p className="mt-3 text-suave">
        Apaga para sempre a conta, os dados da empresa, o histórico de cálculos e os aceites dos termos, e cancela a assinatura. Se quiser guardar uma cópia, use
        &quot;Baixar meus dados&quot; acima antes. Não dá para desfazer. Os XMLs das notas nunca ficaram
        guardados conosco.
      </p>
      <label htmlFor="confirmar-apagar" className="rotulo mt-3">
        Para confirmar, digite APAGAR
      </label>
      <input id="confirmar-apagar" className="campo" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoComplete="off" />
      <button
        type="button"
        onClick={apagar}
        disabled={confirmacao.trim().toUpperCase() !== "APAGAR" || apagando}
        className="mt-3 inline-flex items-center justify-center rounded-md bg-red-700 px-5 py-3 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
      >
        {apagando ? "Apagando…" : "Apagar conta para sempre"}
      </button>
      {erro && <p role="alert" className="mt-3 bg-red-50 p-3 text-red-800">{erro}</p>}
    </details>
  );
}
