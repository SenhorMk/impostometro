"use client";

/**
 * T54 · Confirmação da inscrição na lista de espera (confirmação dupla).
 * O link do e-mail é /lista-espera/confirmar#t=<token>. O token fica no fragmento (#), que o navegador
 * não manda ao servidor (fora de log, analytics e Referer). A página tira o fragmento da barra de
 * endereço e só manda o POST depois do clique em "Confirmar meu e-mail": o antivírus ou a
 * pré-visualização do programa de e-mail, que abrem links sozinhos, não confirmam ninguém.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Estado = { tipo: "pronto" } | { tipo: "enviando" } | { tipo: "fim"; ok: boolean; mensagem: string };

export function ConfirmarLista() {
  // undefined = ainda lendo o endereço; "" = abriu sem token
  const [token, setToken] = useState<string | undefined>(undefined);
  const [estado, setEstado] = useState<Estado>({ tipo: "pronto" });
  const resultado = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get("t") ?? "";
    if (t) history.replaceState(null, "", window.location.pathname); // tira o token da barra e do histórico
    setToken(t); // eslint-disable-line react-hooks/set-state-in-effect -- só no navegador existe o fragmento
  }, []);

  useEffect(() => {
    if (estado.tipo === "fim") resultado.current?.focus();
  }, [estado.tipo]);

  if (estado.tipo === "fim") {
    return (
      <div ref={resultado} tabIndex={-1} className="mt-6 outline-none">
        <p role={estado.ok ? "status" : "alert"} className={`border-l-4 bg-white px-4 py-3 text-sm ${estado.ok ? "border-tinta" : "border-red-800 text-red-800"}`}>
          {estado.mensagem}
        </p>
        <p className="mt-6">
          <Link href="/#calculadora" className="botao-primario">
            Usar a calculadora grátis
          </Link>
        </p>
        {estado.ok && (
          <p className="mt-6 text-sm text-suave">
            Mudou de ideia?{" "}
            <Link href="/lista-espera/sair" className="underline underline-offset-2">
              Sair da lista
            </Link>
          </p>
        )}
      </div>
    );
  }

  if (token === undefined) return <p className="mt-6 text-suave">Carregando…</p>;
  if (!token) {
    return (
      <p className="mt-6 text-suave">
        Esta página só funciona pelo botão do e-mail de confirmação. Se o e-mail não chegou, olhe o spam ou{" "}
        <Link href="/lista-espera" className="underline underline-offset-2">
          inscreva-se de novo
        </Link>
        .
      </p>
    );
  }

  async function confirmar() {
    setEstado({ tipo: "enviando" });
    try {
      const r = await fetch("/api/lista-espera/confirmar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const json = (await r.json().catch(() => null)) as { ok?: boolean; mensagem?: string } | null;
      setEstado({
        tipo: "fim",
        ok: Boolean(r.ok && json?.ok),
        mensagem: typeof json?.mensagem === "string" ? json.mensagem : "Não deu certo agora. Tente de novo em instantes.",
      });
    } catch {
      setEstado({ tipo: "fim", ok: false, mensagem: "Sem conexão com o site. Confira a internet e abra o link do e-mail de novo." });
    }
  }

  return (
    <div className="mt-6">
      <p className="text-suave">
        Falta só este clique. Ao confirmar, você entra na lista e recebe <strong className="text-tinta">um único e-mail</strong> quando a assinatura
        abrir. O e-mail fica guardado por até 6 meses e você pode sair quando quiser.
      </p>
      <button type="button" onClick={confirmar} disabled={estado.tipo === "enviando"} aria-busy={estado.tipo === "enviando"} className="botao-primario mt-6">
        {estado.tipo === "enviando" ? "Confirmando…" : "Confirmar meu e-mail"}
      </button>
    </div>
  );
}
