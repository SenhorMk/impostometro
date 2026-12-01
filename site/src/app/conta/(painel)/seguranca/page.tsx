import type { Metadata } from "next";
import { Seguranca } from "@/components/conta/Seguranca";

export const metadata: Metadata = { title: "Acesso e segurança", robots: { index: false } };

/** E-mail, senha, formas de entrar e sair de todos os aparelhos. */
export default function Pagina() {
  return <Seguranca />;
}
