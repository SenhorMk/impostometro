/**
 * Cartões e grade das ferramentas (T77). Sem estado nem dados do servidor: serve na página inicial,
 * em /ferramentas, nas páginas de cada ferramenta e dentro da área da conta.
 */
import Link from "next/link";
import type { Ferramenta } from "@/dados/ferramentas";
import { IconeFerramenta } from "./Icone";

/** `naConta`: dentro de Minha conta a pessoa já entrou, então as etiquetas "Grátis" e "Com conta" saem. */
export function CartaoFerramenta({ ferramenta, compacto = false, naConta = false }: { ferramenta: Ferramenta; compacto?: boolean; naConta?: boolean }) {
  const f = ferramenta;
  return (
    <Link
      href={f.href}
      className="cartao-surgir group relative flex h-full flex-col border border-tinta bg-white p-4 transition duration-200 hover:-translate-y-1 hover:shadow-[5px_5px_0_var(--color-tinta)] focus-visible:-translate-y-1 focus-visible:shadow-[5px_5px_0_var(--color-tinta)] focus-visible:outline-none motion-reduce:transform-none motion-reduce:transition-none sm:p-5"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center border border-tinta bg-fundo transition-colors duration-200 group-hover:bg-destaque">
          <IconeFerramenta icone={f.icone} />
        </span>
        <span className="flex flex-wrap justify-end gap-1.5">
          {f.novo && <span className="bg-tinta px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-papel">Novo</span>}
          {naConta ? null : f.conta ? (
            <span className="border border-borda px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-suave">Com conta</span>
          ) : (
            !compacto && <span className="hidden border border-marca-200 bg-marca-50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-marca-800 sm:inline">Grátis</span>
          )}
        </span>
      </span>
      <span className="mt-4 flex items-baseline justify-between gap-2 font-semibold leading-snug">
        {f.nome}
        <span aria-hidden className="text-suave transition-transform duration-200 group-hover:translate-x-1 group-hover:text-tinta motion-reduce:transform-none">→</span>
      </span>
      {!compacto && <span className="mt-1 text-sm leading-relaxed text-suave">{f.resumo}</span>}
    </Link>
  );
}

/** `colunas`: 4 no computador (páginas largas) ou 3 (colunas estreitas, como a área da conta e os guias). */
export function GradeFerramentas({ ferramentas, compacto = false, naConta = false, colunas = 4, className = "" }: {
  ferramentas: Ferramenta[];
  compacto?: boolean;
  naConta?: boolean;
  colunas?: 3 | 4;
  className?: string;
}) {
  return (
    <ul className={`grid grid-cols-2 gap-3 sm:gap-4 ${colunas === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"} ${className}`}>
      {ferramentas.map((f) => (
        <li key={f.id}>
          <CartaoFerramenta ferramenta={f} compacto={compacto} naConta={naConta} />
        </li>
      ))}
    </ul>
  );
}
