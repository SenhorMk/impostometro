import { SELO_MK } from "./desenho";

/**
 * Marca "Calcula Reforma by mkautobots" (direção A, "carimbo mk", escolhida pelo Mateus em 01/12/2026).
 * O selo é desenhado em SVG (sem arquivo de imagem), então fica nítido em qualquer tela.
 * O nome é texto de verdade, na fonte do site, para leitores de tela e para o Google.
 * Regras de uso e arquivos para baixar: docs/marca.md e public/marca/.
 */
export function SeloMk({ className = "h-9 w-9", invertido = false }: { className?: string; invertido?: boolean }) {
  const tinta = invertido ? "var(--color-papel)" : "var(--color-tinta)";
  const papel = invertido ? "var(--color-tinta)" : "var(--color-papel)";
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden focusable="false">
      <rect width="64" height="64" fill={tinta} />
      <rect x="4.5" y="4.5" width="55" height="55" fill="none" stroke={papel} strokeWidth="2" />
      <path d={SELO_MK} fill={papel} />
    </svg>
  );
}

/** Selo + nome + "by mkautobots". `tamanho` muda só a escala. */
export function Logotipo({ tamanho = "normal" }: { tamanho?: "normal" | "grande" }) {
  const grande = tamanho === "grande";
  return (
    <span className="flex items-center gap-2.5">
      <SeloMk className={grande ? "h-11 w-11" : "h-8 w-8 sm:h-9 sm:w-9"} />
      <span className="flex flex-col leading-none">
        <span className={`whitespace-nowrap font-serif font-semibold tracking-tight ${grande ? "text-2xl" : "text-lg sm:text-xl"}`}>
          Calcula Reforma
        </span>
        <span className="mt-1 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.18em] text-suave">
          by mkautobots
        </span>
      </span>
    </span>
  );
}
