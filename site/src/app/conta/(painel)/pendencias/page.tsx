import type { Metadata } from "next";
import { PendenciasEAprovacoes } from "@/components/conta/PendenciasEAprovacoes";

export const metadata: Metadata = { title: "Pendências e aprovações", robots: { index: false } };

/** T69: o que falta resolver em cada empresa e os pedidos do assistente de IA esperando aprovação. */
export default function Pagina() {
  return <PendenciasEAprovacoes />;
}
