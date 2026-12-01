import { ImageResponse } from "next/og";
import { LOGOTIPO, SELO_MK } from "@/components/marca/desenho";

/**
 * Imagem que aparece quando alguém compartilha o link no WhatsApp, LinkedIn etc.
 * Gerada no build a partir deste código (sem arquivo de imagem no repositório).
 */
export const alt = "Calculadora de CBS e IBS de 2027: quanto sua empresa vai pagar de imposto";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ImagemCompartilhamento() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#faf9f5",
          color: "#141414",
          borderBottom: "24px solid #141414",
          fontFamily: "sans-serif",
        }}
      >
        {/* Marca inteira em contorno (mesmo desenho de public/marca/calcula-reforma-mkautobots.svg). */}
        <svg width={LOGOTIPO.largura * 1.25} height={80} viewBox={`0 0 ${LOGOTIPO.largura} 64`}>
          <rect width="64" height="64" fill="#141414" />
          <rect x="4.5" y="4.5" width="55" height="55" fill="none" stroke="#faf9f5" strokeWidth="2" />
          <path d={SELO_MK} fill="#faf9f5" />
          <path d={LOGOTIPO.nome} fill="#141414" />
          <path d={LOGOTIPO.por} fill="#57554f" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 72, fontWeight: 800, lineHeight: 1.1, letterSpacing: -2 }}>
            Quanto de imposto a sua empresa paga&nbsp;<span style={{ background: "#fbe88a" }}>a partir de 2027</span>
          </div>
          <div style={{ marginTop: 24, fontSize: 32, color: "#57554f" }}>
            CBS e IBS em 2 minutos. Grátis, sem cadastro e com a conta aberta.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#57554f" }}>
          Site independente, não é do governo. Usa a calculadora de código aberto da Receita Federal (licença MIT).
        </div>
      </div>
    ),
    size,
  );
}
