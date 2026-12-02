import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { Rodape } from "@/components/Rodape";
import { SairDaLista } from "@/components/SairDaLista";

// O link do aviso traz o token no fragmento (#t=): fora do Google e sem mandar o endereço a outros sites.
export const metadata: Metadata = { title: "Sair da lista de espera", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** T49: saída da lista de espera, pelo link do aviso (#t=) ou, antes dele, pelo e-mail + CAPTCHA. Abrir a página não apaga nada. */
export default function PaginaSairDaLista() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-md px-4 py-16">
        <h1 className="font-serif text-3xl font-semibold">Sair da lista de espera</h1>
        <SairDaLista />
      </main>
      <Rodape />
    </>
  );
}
