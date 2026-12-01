import type { Metadata } from "next";
import { Historico } from "@/components/Historico";

export const metadata: Metadata = { title: "Histórico de cálculos", robots: { index: false } };

/** Histórico de cálculos da conta (T18) em linha do tempo por mês (T43). */
export default function Pagina() {
  return <Historico />;
}
