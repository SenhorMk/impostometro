"use client";

/**
 * T49 · Confirmação explícita da saída da lista de espera. O token vem no link do e-mail
 * (?t=...). Só o clique em "Confirmar saída" manda o POST: a pré-visualização do link pelo
 * programa de e-mail (que só faz GET) não tira ninguém da lista.
 */
import Link from "next/link";
import { useState } from "react";

type Estado = { tipo: "pronto" } | { tipo: "enviando" } | { tipo: "fim"; ok: boolean; mensagem: string };

export function SairDaLista() {
  const [estado, setEstado] = useState<Estado>({ tipo: "pronto" });

  async function confirmar() {
    const token = new URLSearchParams(window.location.search).get("t") ?? "";
    setEstado({ tipo: "enviando" });
    try {
      const r = await fetch("/api/lista-espera/sair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const json = (await r.json().catch(() => null)) as { ok?: boolean; mensagem?: string } | null;
      setEstado({
        tipo: "fim",
        ok: Boolean(r.ok && json?.ok),
        mensagem: typeof json?.mensagem === "string" ? json.mensagem : "Não deu certo agora. Tente de novo em instantes.",
      });
    } catch {
      setEstado({ tipo: "fim", ok: false, mensagem: "Sem conexão com o site. Confira a internet e tente de novo." });
    }
  }

  if (estado.tipo === "fim") {
    return (
      <div className="mt-6">
        <p role={estado.ok ? "status" : "alert"} className={`border-l-4 bg-white px-4 py-3 text-sm ${estado.ok ? "border-tinta" : "border-red-800 text-red-800"}`}>
          {estado.mensagem}
        </p>
        {!estado.ok && (
          <p className="mt-4 text-sm text-suave">
            Se preferir, peça a saída pelo <Link href="/contato" className="underline">contato</Link>, escrevendo do mesmo e-mail que está na lista.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <p className="text-suave">
        Ao confirmar, o seu e-mail é apagado da lista na hora e você não recebe o aviso de abertura da assinatura.
      </p>
      <button
        type="button"
        onClick={confirmar}
        disabled={estado.tipo === "enviando"}
        aria-busy={estado.tipo === "enviando"}
        className="botao-primario mt-6"
      >
        {estado.tipo === "enviando" ? "Saindo…" : "Confirmar saída"}
      </button>
    </div>
  );
}
