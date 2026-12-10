import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { ListaEspera } from "@/components/ListaEspera";
import { Rodape } from "@/components/Rodape";
import { faseDeTestes, modoDeAcesso } from "@/lib/acesso-regras";

export const metadata: Metadata = {
  title: "Lista de espera da assinatura",
  description: "Deixe só o seu e-mail e receba um único aviso quando a assinatura do Calcula Reforma abrir. Sem criar conta.",
  alternates: { canonical: "/lista-espera" },
};

/**
 * T54: página própria da lista de espera, para ter um endereço fixo (testar em produção, link do
 * e-mail de confirmação vencido, divulgação). A ligação ao card de preço da página inicial segue no T51.
 */
export default function PaginaListaEspera() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-md px-4 py-16">
        <h1 className="font-serif text-3xl font-semibold">Avise-me quando a assinatura abrir</h1>
        <p className="mt-4 text-suave">
          A calculadora de uma venda por vez já é grátis. A assinatura (importar as notas do mês, relatórios e histórico) abre em breve.
          Deixe o seu e-mail: mandamos um link para você confirmar e, depois, um único aviso quando abrir.
        </p>
        {faseDeTestes(modoDeAcesso()) && (
          <p className="mt-4 rounded-xl bg-marca-50 p-3 text-sm text-marca-900">
            Não precisa esperar: na fase de testes, quem{" "}
            <Link href="/entrar" className="font-semibold underline">
              cria uma conta grátis
            </Link>{" "}
            já usa todas as funções, sem cartão e sem cobrança.
          </p>
        )}
        <div className="mt-8">
          <ListaEspera origem="site" />
        </div>
        <p className="mt-10 text-sm text-suave">
          Enquanto isso,{" "}
          <Link href="/#calculadora" className="underline underline-offset-2">
            use a calculadora grátis
          </Link>
          .
        </p>
      </main>
      <Rodape />
    </>
  );
}
