import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { NovaSenha } from "@/components/NovaSenha";
import { Rodape } from "@/components/Rodape";

export const metadata: Metadata = { title: "Senha", robots: { index: false } };

/** Criar ou trocar a senha (01/12/2026): pelo link "esqueci minha senha" ou de dentro da conta. */
export default function PaginaSenha() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-md px-4 py-16">
        <NovaSenha />
      </main>
      <Rodape />
    </>
  );
}
