import { Cabecalho } from "@/components/Cabecalho";
import { Rodape } from "@/components/Rodape";

export default function CarregandoGuia() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-16">
        <p role="status" className="text-suave">Abrindo o passo a passo…</p>
      </main>
      <Rodape />
    </>
  );
}
