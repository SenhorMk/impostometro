/**
 * Ponte entre as notas lidas (nfe.ts) e o cálculo do lote (lote.ts), sem depender do motor.
 * Usada pelo importador (no navegador) e pela demonstração pública (T50, no servidor),
 * para que os dois sigam exatamente o mesmo caminho.
 */
import type { ItemCalculado, NotaCalculada, NotaParaCalcular } from "./lote.ts";
import { codigoDoItem, type NotaLida } from "./nfe.ts";
import { codigoValido, SUGESTAO_PADRAO } from "./premissas.ts";

/** Cada nota vira um pedido só com dados fiscais. Itens sem NCM (ou NBS, no serviço) válido não são enviados. */
export function pedidoDaNota(n: NotaLida, idx: number): NotaParaCalcular {
  return {
    chave: (n.chave || `arquivo-${idx}`).slice(0, 60),
    data: n.data,
    municipio: n.municipio,
    uf: n.uf,
    itens: n.itens
      .filter((i) => codigoValido(i))
      .map((i) => ({
        numero: i.numero,
        ncm: i.nbs !== undefined ? "" : i.ncm,
        ...(i.nbs !== undefined ? { nbs: i.nbs } : {}),
        baseCentavos: Math.max(0, i.baseCentavos),
        quantidade: i.quantidade,
        unidade: i.unidade,
        cClassTrib: i.classificacaoUsada ?? SUGESTAO_PADRAO,
        ...(i.cfop ? { cfop: i.cfop } : {}),
      })),
  };
}

/** Junta o que voltou da calculadora com os itens que nem foram enviados (sem NCM/NBS válido). */
export function juntarResultado(n: NotaLida, nc: NotaCalculada | null): NotaCalculada {
  const porNumero = new Map((nc?.itens ?? []).map((i) => [i.numero, i]));
  const itens = n.itens.map(
    (i): ItemCalculado =>
      porNumero.get(i.numero) ?? {
        numero: i.numero,
        estado: "SEM_NCM",
        ok: false,
        mensagem: mensagemSemCodigo(i),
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

function mensagemSemCodigo(i: NotaLida["itens"][number]): string {
  const { tipo, codigo } = codigoDoItem(i);
  if (tipo === "NBS") return codigo ? `O código NBS "${codigo}" da nota não tem 9 números.` : "A nota não informa o código NBS do serviço (campo cNBS).";
  return codigo ? `O NCM "${codigo}" da nota não tem 8 números.` : "A nota não informa o NCM deste item.";
}
