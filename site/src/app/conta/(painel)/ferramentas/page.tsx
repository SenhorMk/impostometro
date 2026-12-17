import type { Metadata } from "next";
import { FerramentasConta } from "@/components/conta/FerramentasConta";

export const metadata: Metadata = { title: "Ferramentas", robots: { index: false } };

/** T77: todas as funções do site dentro da conta, por grupo. */
export default function Pagina() {
  return <FerramentasConta />;
}
