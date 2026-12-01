import type { Metadata } from "next";
import { VisaoGeral } from "@/components/conta/VisaoGeral";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

/** Minha conta: visão geral do plano, da empresa e do histórico. */
export default function Pagina() {
  return <VisaoGeral />;
}
