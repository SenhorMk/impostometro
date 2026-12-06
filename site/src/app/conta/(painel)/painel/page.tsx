import type { Metadata } from "next";
import { PainelMes } from "@/components/conta/PainelMes";

export const metadata: Metadata = { title: "Painel do mês", robots: { index: false } };

/** Painel do mês (T59): CBS e IBS das notas guardadas, por mês, por produto e o que ficou de fora. */
export default function Pagina() {
  return <PainelMes />;
}
