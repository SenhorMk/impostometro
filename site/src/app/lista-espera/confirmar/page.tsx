import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { ConfirmarLista } from "@/components/ConfirmarLista";
import { Rodape } from "@/components/Rodape";

// O link do e-mail traz o token no fragmento (#t=): fora do Google e sem mandar o endereço a outros sites.
export const metadata: Metadata = { title: "Confirmar e-mail da lista de espera", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** T54: confirmação da lista de espera pelo link do e-mail (#t=). Abrir a página não confirma nada: só o clique. */
export default function PaginaConfirmarLista() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-md px-4 py-16">
        <h1 className="font-serif text-3xl font-semibold">Confirmar seu e-mail</h1>
        <ConfirmarLista />
      </main>
      <Rodape />
    </>
  );
}
