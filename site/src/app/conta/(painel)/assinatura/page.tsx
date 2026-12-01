import type { Metadata } from "next";
import { AssinaturaPagina } from "@/components/conta/AssinaturaPagina";

export const metadata: Metadata = { title: "Assinatura e cobranças", robots: { index: false } };

/** Plano, cobranças e cancelamento (T14, T37). */
export default function Pagina() {
  return <AssinaturaPagina />;
}
