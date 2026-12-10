import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { AutorizarAssistente } from "@/components/AutorizarAssistente";
import { Rodape } from "@/components/Rodape";

export const metadata: Metadata = { title: "Autorizar assistente de IA", robots: { index: false, follow: false } };

/**
 * Tela de autorização do conector com login (T67). O Supabase (servidor OAuth 2.1) manda a pessoa
 * para cá com ?authorization_id=...; ela entra na conta e decide se o assistente pode ler.
 * Caminho configurado no Supabase: Authentication > OAuth Server > Authorization Path.
 */
export default function Pagina() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-lg px-4 py-14">
        <AutorizarAssistente />
      </main>
      <Rodape />
    </>
  );
}
