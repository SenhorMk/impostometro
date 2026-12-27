/**
 * Lista dos produtos (NCM) com Imposto Seletivo, para a página /imposto-seletivo.
 * Roda só no servidor (usa codigos-oficiais.json, grande demais para o navegador).
 * Passa cada NCM de 8 dígitos da tabela oficial pela mesma consulta do porte.
 */
import dados from "../dados/codigos-oficiais.json" with { type: "json" };
import { avisoSeletivo, GRUPOS_SELETIVO, type AvisoSeletivo } from "./imposto-seletivo.ts";
import { INICIO_COBRANCA } from "./calendario.ts";

type Linha = [string, string, string, string, number[]];
const codigos = (dados as unknown as { codigos: Linha[] }).codigos;

export type ProdutoSeletivo = AvisoSeletivo & { descricao: string };
export type GrupoComProdutos = { id: string; nome: string; produtos: ProdutoSeletivo[] };

export function produtosComSeletivo(data = INICIO_COBRANCA): GrupoComProdutos[] {
  const produtos: ProdutoSeletivo[] = [];
  for (const [tipo, codigo, descricao] of codigos) {
    if (tipo !== "ncm" || codigo.length !== 8) continue;
    const aviso = avisoSeletivo(codigo, data);
    if (aviso) produtos.push({ ...aviso, descricao });
  }
  const grupos: GrupoComProdutos[] = GRUPOS_SELETIVO.map((g) => ({
    id: g.id,
    nome: g.nome,
    produtos: produtos.filter((p) => g.prefixos.some((pre) => p.ncm.startsWith(pre))),
  }));
  const semGrupo = produtos.filter((p) => !GRUPOS_SELETIVO.some((g) => g.prefixos.some((pre) => p.ncm.startsWith(pre))));
  if (semGrupo.length) grupos.push({ id: "outros", nome: "Outros produtos", produtos: semGrupo });
  return grupos.filter((g) => g.produtos.length > 0);
}
