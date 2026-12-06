/**
 * Ponte entre as notas lidas (nfe.ts) e o cálculo do lote (lote.ts), sem depender do motor.
 * Usada pelo importador (no navegador) e pela demonstração pública (T50, no servidor),
 * para que os dois sigam exatamente o mesmo caminho.
 */
import type { ItemCalculado, NotaCalculada, NotaParaCalcular } from "./lote.ts";
import type { NotaLida } from "./nfe.ts";
import { ncmValido, SUGESTAO_PADRAO } from "./premissas.ts";

/** Cada nota vira um pedido só com dados fiscais. Itens sem NCM válido não são enviados. */
export function pedidoDaNota(n: NotaLida, idx: number): NotaParaCalcular {
  return {
    chave: (n.chave || `arquivo-${idx}`).slice(0, 60),
    data: n.data,
    municipio: n.municipio,
    uf: n.uf,
    itens: n.itens
      .filter((i) => ncmValido(i.ncm))
      .map((i) => ({
        numero: i.numero,
        ncm: i.ncm,
        baseCentavos: Math.max(0, i.baseCentavos),
        quantidade: i.quantidade,
        unidade: i.unidade,
        cClassTrib: i.classificacaoUsada ?? SUGESTAO_PADRAO,
      })),
  };
}

/** Junta o que voltou da calculadora com os itens que nem foram enviados (sem NCM válido). */
export function juntarResultado(n: NotaLida, nc: NotaCalculada | null): NotaCalculada {
  const porNumero = new Map((nc?.itens ?? []).map((i) => [i.numero, i]));
  const itens = n.itens.map(
    (i): ItemCalculado =>
      porNumero.get(i.numero) ?? {
        numero: i.numero,
        estado: "SEM_NCM",
        ok: false,
        mensagem: i.ncm ? `O NCM "${i.ncm}" da nota não tem 8 números.` : "A nota não informa o NCM deste item.",
      },
  );
  const totais = nc?.totais ?? { baseCentavos: 0, cbsCentavos: 0, ibsCentavos: 0, itensCalculados: 0, itensComErro: 0 };
  return {
    chave: n.chave,
    dataCalculo: nc?.dataCalculo ?? n.data,
    aliquotas: nc?.aliquotas,
    itens,
    totais: { ...totais, itensComErro: itens.filter((i) => !i.ok).length },
  };
}
