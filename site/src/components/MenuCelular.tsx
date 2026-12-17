"use client";

/**
 * Menu do celular (T77). No computador os links ficam no cabeçalho; no celular eles ficavam
 * escondidos e só sobrava "Ajuda". Agora um botão "Menu" abre as páginas e as ferramentas principais.
 * Fecha sozinho ao trocar de página e com a tecla Esc.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { IconeFerramenta } from "@/components/ferramentas/Icone";
import { FERRAMENTAS } from "@/dados/ferramentas";
import { LINKS_CABECALHO } from "./links-cabecalho";

export function MenuCelular() {
  const [aberto, setAberto] = useState(false);
  const [caminhoAberto, setCaminhoAberto] = useState<string | null>(null);
  const caminho = usePathname();
  const id = useId();
  // Trocou de página: o menu fecha (comparado no render, sem efeito).
  const visivel = aberto && caminhoAberto === caminho;

  useEffect(() => {
    if (!visivel) return;
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [visivel]);

  const destaque = FERRAMENTAS.filter((f) => f.inicio && f.id !== "venda").slice(0, 6);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={visivel}
        aria-controls={id}
        onClick={() => {
          setCaminhoAberto(caminho);
          setAberto(!visivel);
        }}
        aria-label={visivel ? "Fechar o menu" : "Abrir o menu"}
        className="flex items-center gap-1.5 p-2 text-sm font-medium text-tinta"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
          {visivel ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        <span className="hidden sm:inline">Menu</span>
      </button>
      {visivel && (
        <div id={id} className="absolute inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-tinta bg-papel shadow-[0_8px_0_rgba(20,20,20,0.06)]">
          <div className="mx-auto max-w-6xl px-4 py-5">
            <p className="rotulo-secao">Ferramentas</p>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {destaque.map((f) => (
                <li key={f.id}>
                  <Link href={f.href} onClick={() => setAberto(false)} className="flex h-full items-center gap-2.5 border border-tinta bg-white p-2.5 text-sm font-medium leading-tight active:bg-destaque">
                    <IconeFerramenta icone={f.icone} className="h-5 w-5 shrink-0" />
                    {f.nome}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/ferramentas" onClick={() => setAberto(false)} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
              Ver todas as ferramentas →
            </Link>
            <ul className="mt-5 divide-y divide-borda border-y border-borda">
              {[...LINKS_CABECALHO.filter((l) => l.href !== "/ferramentas"), { href: "/conta", nome: "Minha conta" }].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setAberto(false)} className="flex items-center justify-between py-3 text-base">
                    {l.nome}
                    <span aria-hidden className="text-suave">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
