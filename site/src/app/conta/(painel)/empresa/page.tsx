import type { Metadata } from "next";
import { EmpresaConta } from "@/components/conta/EmpresaPagina";

export const metadata: Metadata = { title: "Empresa", robots: { index: false } };

/** Dados da empresa usados nos cálculos (T15). */
export default function Pagina() {
  return <EmpresaConta />;
}
