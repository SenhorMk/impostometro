"use client";

/**
 * "Entrar" ou "Minha conta" no cabeçalho (01/12/2026), conforme o login guardado no navegador.
 * No servidor (e enquanto confere) mostra "Entrar", que leva à conta de qualquer jeito.
 */
import Link from "next/link";
import { useSessao } from "@/lib/sessao";

export function LinkConta() {
  const sessao = useSessao();
  const logado = sessao.configurado && Boolean(sessao.usuario);
  if (logado) {
    return (
      <Link href="/conta" className="px-2 py-2 text-sm font-medium text-tinta underline decoration-borda underline-offset-4 hover:decoration-tinta sm:px-3">
        <span className="sm:hidden">Conta</span>
        <span className="hidden sm:inline">Minha conta</span>
      </Link>
    );
  }
  return (
    <Link href="/entrar" className="hidden px-3 py-2 text-sm font-medium text-suave hover:text-tinta sm:block">
      Entrar
    </Link>
  );
}
