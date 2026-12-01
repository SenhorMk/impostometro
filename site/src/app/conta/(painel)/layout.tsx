import { Cabecalho } from "@/components/Cabecalho";
import { PainelConta } from "@/components/conta/PainelConta";
import { Rodape } from "@/components/Rodape";

/**
 * Área da conta (01/12/2026): menu das seções + login + aceite dos termos, para todas as
 * páginas deste grupo. O "(painel)" não aparece no endereço: /conta, /conta/empresa etc.
 * /conta/senha fica fora do grupo porque também atende quem esqueceu a senha e não entrou.
 */
export default function LayoutConta({ children }: LayoutProps<"/conta">) {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
        <PainelConta>{children}</PainelConta>
      </main>
      <Rodape />
    </>
  );
}
