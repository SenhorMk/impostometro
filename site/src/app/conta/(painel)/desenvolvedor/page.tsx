import type { Metadata } from "next";
import { ChavesApi } from "@/components/conta/ChavesApi";

export const metadata: Metadata = { title: "API e integrações", robots: { index: false } };

/** T68: chaves da API, uso por dia e atalhos para conectar sistemas e assistentes de IA. */
export default function Pagina() {
  return <ChavesApi />;
}
