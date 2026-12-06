/**
 * Demonstração pública (T50): um mês FICTÍCIO de notas, calculado pelo mesmo caminho
 * da importação de verdade, no servidor, sem conta, banco, histórico ou cobrança.
 *
 *   arquivos fictícios → lerNota (nfe.ts) → prepararAnalise (preparo.ts)
 *   → aplicarClassificacoes (premissas.ts) → pedidoDaNota / juntarResultado (lote-pedidos.ts)
 *   → calcularNota (lote.ts, que chama o porte da calculadora da Receita)
 *
 * Nenhum valor é digitado à mão: se a calculadora mudar, a demonstração muda junto.
 */
import { cacheLife } from "next/cache";
import { arquivosDaDemonstracao, EMPRESA_DEMONSTRACAO } from "./exemplos-nfe/demonstracao";
import { calcularNota, versaoDoLote } from "./lote";
import { juntarResultado, pedidoDaNota } from "./lote-pedidos";
import { lerNota, type NotaLida } from "./nfe";
import { aplicarClassificacoes, resumirPremissas } from "./premissas";
import { prepararAnalise, type NotaFora } from "./preparo";
import { resumirCobertura, type Cobertura } from "./relatorio";
import type { LoteCalculado, NotaParaMostrar } from "@/components/ResultadoLote";

export type Demonstracao = {
  empresa: string;
  arquivos: number;
  naoLidos: { arquivo: string; motivo: string }[];
  fora: Pick<NotaFora, "numero" | "explicacao">[];
  resultado: LoteCalculado;
  notas: NotaParaMostrar[];
  cobertura: Cobertura;
};

/** "use cache" (como em exemplos.ts): calcula uma vez por deploy e a página sai pronta. */
export async function montarDemonstracao(): Promise<Demonstracao> {
  "use cache";
  cacheLife("max");
  const arquivos = arquivosDaDemonstracao();
  const lidas: NotaLida[] = [];
  const naoLidos: { arquivo: string; motivo: string }[] = [];
  for (const a of arquivos) {
    const r = lerNota(a.nome, a.texto);
    if (r.ok) lidas.push(r.nota);
    else naoLidos.push({ arquivo: r.arquivo, motivo: r.motivo });
  }

  const preparo = prepararAnalise({ lidas, limiteNotas: 500, arquivosNaoLidos: naoLidos.length });
  // Todas as classificações vêm da própria nota: nada é "sugerido" na demonstração.
  const comClassificacao = aplicarClassificacoes(preparo.aceitas, () => "", false);
  const calculadas = comClassificacao.map((n, idx) => {
    const pedido = pedidoDaNota(n, idx);
    return juntarResultado(n, pedido.itens.length > 0 ? calcularNota(pedido) : null);
  });

  const cobertura = resumirCobertura(preparo);
  const empresa = `${EMPRESA_DEMONSTRACAO.nome} · dados de demonstração`;

  return {
    empresa,
    arquivos: arquivos.length,
    naoLidos,
    fora: preparo.fora.map((f) => ({ numero: f.numero, explicacao: f.explicacao })),
    resultado: { notas: calculadas, ...versaoDoLote(), premissas: resumirPremissas(comClassificacao, 1, null) },
    notas: comClassificacao,
    // O nome fictício vai para o PDF e para a planilha, para ninguém confundir com uma empresa real.
    cobertura: { ...cobertura, empresa, resumo: `${empresa} · ${cobertura.periodo}` },
  };
}
