import Link from "next/link";
import { Logotipo } from "@/components/marca/Marca";
import { SITE } from "@/lib/config";
import { BarraConta } from "./BarraConta";
import { LinkConta } from "./LinkConta";
import { LINKS_CABECALHO } from "./links-cabecalho";
import { MenuCelular } from "./MenuCelular";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-30 border-b border-tinta bg-papel/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label={`${SITE.nomeCompleto}, página inicial`} className="shrink-0">
          <Logotipo />
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex">
          {LINKS_CABECALHO.map((l) =>
            l.href === "/ferramentas" ? (
              <Link key={l.href} href={l.href} className="border border-tinta px-2.5 py-1 font-medium text-tinta transition hover:bg-tinta hover:text-papel">
                {l.nome}
              </Link>
            ) : (
              <Link key={l.href} href={l.href} className="text-suave hover:text-tinta">{l.nome}</Link>
            ),
          )}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <MenuCelular />
          <LinkConta />
          <Link href="/#calculadora" className="botao-primario whitespace-nowrap px-3.5 py-2 text-sm">
            Calcular<span className="hidden sm:inline">&nbsp;grátis</span>
          </Link>
        </div>
      </div>
      {/* Logado e fora da conta: caminho de volta para o perfil e atalhos (some dentro de /conta). */}
      <BarraConta />
    </header>
  );
}
