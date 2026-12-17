/**
 * Ícones das ferramentas (T77): traço simples de 1,6 px, no mesmo espírito do selo da marca.
 * Desenhados à mão em SVG para não trazer biblioteca de ícones ao site.
 */
import type { IdIcone } from "@/dados/ferramentas";

const DESENHOS: Record<IdIcone, React.ReactNode> = {
  calculadora: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="M8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5v3M8.5 18h.01M12 18h.01" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  balanca: <path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5zM2.5 13a2.5 2 0 0 0 5 0M16.5 13a2.5 2 0 0 0 5 0" />,
  caixa: (
    <>
      <path d="M3.5 8 12 4l8.5 4v9L12 21l-8.5-4z" />
      <path d="M3.5 8 12 12l8.5-4M12 12v9M7.75 6l8.5 4" />
    </>
  ),
  aperto: <path d="M3 11l4-4 3 1 3-2 4 1 4 4M3 11l5 5 2-1 2 2 2-1 2 1 4-5M10 15l-2-2M12 13l-2-2M14 13l-1.5-1.5" />,
  garrafa: <path d="M10 3h4v4l2 3v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3zM8 13h8M8 17h8" />,
  grade: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  pergunta: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17h.01" />
    </>
  ),
  lista: <path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9" />,
  casa: <path d="M3 11 12 4l9 7M5 9.5V20h5v-5h4v5h5V9.5" />,
  livro: <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5zM11 20h2" />,
  conversa: <path d="M4 5h16v11H9l-4 3.5V16H4zM8 9h8M8 12.5h5" />,
  nuvem: <path d="M7 18h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 9a4.5 4.5 0 0 0 0 9zM12 16v-6M9.5 12.5 12 10l2.5 2.5" />,
  painel: <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6M20 16v-9" />,
  sino: <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  relogio: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  predio: <path d="M4 20h16M6 20V5h8v15M14 10h4v10M9 8h2M9 11h2M9 14h2M9 17h2" />,
  codigo: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" />,
  filme: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="M10 9.5v5l4-2.5z" />
    </>
  ),
};

export function IconeFerramenta({ icone, className = "h-6 w-6" }: { icone: IdIcone; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {DESENHOS[icone]}
    </svg>
  );
}
