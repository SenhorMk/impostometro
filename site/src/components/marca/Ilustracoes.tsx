import { SELO_MK } from "./desenho";

/**
 * Ilustrações do site, desenhadas em SVG no próprio código (T46).
 * Custo zero e sem licença de terceiros: são obra deste projeto e seguem a licença do repositório.
 * Estilo "documento fiscal": traço de tinta, papel claro e marca-texto amarelo, sem sombras nem gradientes.
 * São decorativas (aria-hidden): o texto ao lado já diz tudo o que a imagem mostra.
 */

const TINTA = "var(--color-tinta)";
const PAPEL = "var(--color-papel)";
const BORDA = "var(--color-borda)";
const AMARELO = "var(--color-marcatexto)";

/** Linhas de texto de mentira (barras finas), como numa folha impressa. */
function Linhas({ x, y, larguras, passo = 9 }: { x: number; y: number; larguras: number[]; passo?: number }) {
  return (
    <>
      {larguras.map((w, i) => (
        <rect key={i} x={x} y={y + i * passo} width={w} height="2.5" fill={BORDA} />
      ))}
    </>
  );
}

/** Notas fiscais (XML) viram um relatório do mês: usada no plano Assinante. */
export function IlustracaoImportar({ className = "" }: { className?: string }) {
  const notas = [30, 22, 14];
  return (
    <svg viewBox="0 0 320 140" className={className} aria-hidden focusable="false">
      {notas.map((y, i) => (
        <g key={y}>
          <rect x={8 + i * 8} y={y} width="84" height="104" fill={PAPEL} stroke={TINTA} strokeWidth="1.5" />
          {i === 2 && (
            <>
              <text x={34} y={y + 20} className="font-mono" fontSize="11" fontWeight="600" fill={TINTA}>NF-e</text>
              <text x={84} y={y + 20} className="font-mono" fontSize="9" fill={TINTA} textAnchor="end">.xml</text>
              <Linhas x={34} y={y + 32} larguras={[50, 40, 56, 34, 46, 28]} />
            </>
          )}
        </g>
      ))}
      <path d="M126 70 H178" stroke={TINTA} strokeWidth="1.5" strokeDasharray="4 4" />
      <path d="M174 64 L182 70 L174 76" fill="none" stroke={TINTA} strokeWidth="1.5" />
      <rect x="196" y="8" width="116" height="124" fill={PAPEL} stroke={TINTA} strokeWidth="1.5" />
      <text x="206" y="26" className="font-mono" fontSize="9" fontWeight="600" fill={TINTA}>RELATÓRIO DO MÊS</text>
      <path d="M206 33 H302" stroke={TINTA} strokeWidth="1" />
      {[44, 56, 68, 80, 92].map((y, i) => (
        <g key={y}>
          <rect x="206" y={y} width={[40, 52, 34, 46, 38][i]} height="2.5" fill={BORDA} />
          <rect x={302 - [22, 18, 26, 20, 24][i]} y={y} width={[22, 18, 26, 20, 24][i]} height="2.5" fill={TINTA} />
        </g>
      ))}
      <path d="M206 104 H302" stroke={TINTA} strokeWidth="1" />
      <rect x="204" y="110" width="100" height="14" fill={AMARELO} />
      <text x="208" y="121" className="font-mono" fontSize="9" fontWeight="600" fill={TINTA}>Total</text>
      <text x="300" y="121" className="font-mono" fontSize="9" fontWeight="600" fill={TINTA} textAnchor="end">CBS + IBS</text>
    </svg>
  );
}

/** Uma nota com a conta aberta e o carimbo "mk" da marca: usada no convite final da página inicial. */
export function IlustracaoCarimbo({ className = "" }: { className?: string }) {
  // Picote do papel na parte de baixo.
  const picote: string[] = [];
  for (let x = 150, baixo = true; x > 20; x -= 6, baixo = !baixo) picote.push(`${x - 6},${baixo ? 144 : 150}`);
  return (
    <svg viewBox="0 0 240 160" className={className} aria-hidden focusable="false">
      <path d={`M20 8 H150 V150 L${picote.join(" L")} L20 150 Z`} fill={PAPEL} stroke={TINTA} strokeWidth="1.5" strokeLinejoin="round" />
      <text x="30" y="26" className="font-mono" fontSize="9" fontWeight="600" fill={TINTA}>VENDA · EXEMPLO</text>
      <path d="M30 33 H140" stroke={TINTA} strokeWidth="1" />
      {[44, 56, 68, 80].map((y, i) => (
        <g key={y}>
          <rect x="30" y={y} width={[44, 56, 38, 50][i]} height="2.5" fill={BORDA} />
          <rect x={140 - [20, 16, 24, 18][i]} y={y} width={[20, 16, 24, 18][i]} height="2.5" fill={TINTA} />
        </g>
      ))}
      <path d="M30 94 H140" stroke={TINTA} strokeWidth="1" />
      <rect x="28" y="100" width="114" height="15" fill={AMARELO} />
      <text x="32" y="111" className="font-mono" fontSize="9" fontWeight="600" fill={TINTA}>Imposto</text>
      <text x="138" y="111" className="font-mono" fontSize="9" fontWeight="600" fill={TINTA} textAnchor="end">conta aberta</text>
      {/* Carimbo: o selo "mk" em traço, levemente torto, como carimbo de verdade. */}
      <g transform="translate(150 70) rotate(-9) scale(1.25)" opacity="0.92">
        <rect width="64" height="64" fill={PAPEL} stroke={TINTA} strokeWidth="3" />
        <rect x="6" y="6" width="52" height="52" fill="none" stroke={TINTA} strokeWidth="1.2" />
        <path d={SELO_MK} fill={TINTA} />
      </g>
    </svg>
  );
}

/** Caderno aberto com uma linha grifada: usada no índice dos guias. */
export function IlustracaoGuia({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 120" className={className} aria-hidden focusable="false">
      <path d="M150 16 C120 8 60 8 14 14 V108 C60 102 120 102 150 110 Z" fill={PAPEL} stroke={TINTA} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M150 16 C180 8 240 8 286 14 V108 C240 102 180 102 150 110 Z" fill={PAPEL} stroke={TINTA} strokeWidth="1.5" strokeLinejoin="round" />
      <text x="30" y="34" className="font-serif" fontSize="15" fontWeight="600" fill={TINTA}>O que é a CBS</text>
      <Linhas x={30} y={46} larguras={[100, 86, 104, 70, 96, 60]} />
      <rect x="166" y="28" width="82" height="13" fill={AMARELO} />
      <text x="170" y="38" className="font-mono" fontSize="9" fontWeight="600" fill={TINTA}>2027: começa</text>
      <Linhas x={170} y={52} larguras={[96, 104, 80, 98, 66]} />
    </svg>
  );
}
