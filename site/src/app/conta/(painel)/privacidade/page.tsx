import type { Metadata } from "next";
import { PrivacidadeConta } from "@/components/conta/PrivacidadeConta";

export const metadata: Metadata = { title: "Privacidade e dados", robots: { index: false } };

/** Direitos do titular na conta (LGPD, T41). */
export default function Pagina() {
  return <PrivacidadeConta />;
}
