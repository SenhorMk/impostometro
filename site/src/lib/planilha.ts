/**
 * Planilha do lote para mandar ao contador ("Relatório para mandar ao contador", plano assinante).
 *
 * CSV no jeito do Excel brasileiro: separador ";", vírgula decimal e marca UTF-8 no começo
 * (sem ela o Excel mostra os acentos errados). Uma linha por item, com os mesmos números
 * da tela; item que a calculadora não calculou sai com o motivo e sem valores.
 */
import type { NotaCalculada } from "./lote.ts";
import type { NotaLida } from "./nfe.ts";
import type { Premissas } from "./premissas.ts";
import { montarRelatorio, type Cobertura } from "./relatorio.ts";
import { mudancasDoItem, NOME_DO_GRUPO, type Comparacao } from "./cenarios.ts";

export type NotaParaPlanilha = Pick<NotaLida, "chave" | "modelo" | "numero" | "serie" | "data" | "uf" | "itens">;
export type Versoes = { versaoMotor: string; versaoTabelaMotor: string; versaoTabelaAliquotas: string };

const COLUNAS = [
  "Modelo", "Número", "Série", "Data", "UF", "Chave de acesso",
  "Item", "Descrição", "NCM/NBS", "CFOP", "cClassTrib", "Origem da classificação", "Origem da base",
  "Base (R$)", "CBS (R$)", "IBS (R$)", "CBS + IBS (R$)", "Redução CBS (%)", "Alíquota efetiva CBS (%)", "Situação",
  "Memória de cálculo oficial (CBS)",
];

/** centavos → "1234,56" (sem separador de milhar, para o Excel ler como número) */
const reais = (c: number | undefined) => (c === undefined ? "" : `${c < 0 ? "-" : ""}${Math.floor(Math.abs(c) / 100)},${String(Math.abs(c) % 100).padStart(2, "0")}`);
const pct = (t: string | undefined) => (t ? t.replace(".", ",") : "");
const dataBR = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "");

/** Protege o texto: aspas, ";" e quebras de linha; e não deixa o Excel rodar fórmula (=, +, -, @). */
export function celula(v: string): string {
  let t = v.replace(/\r?\n/g, " ");
  if (/^[=+\-@\t]/.test(t)) t = `'${t}`;
  return /[";]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/** Código só com números (chave de 44 dígitos, NCM com zero à esquerda): o Excel estragaria
 * como número (1,23E+43, ou 01022990 → 1022990). ="..." faz o Excel mostrar como texto. */
type Celula = string | { codigo: string } | { numero: string };
const codigo = (v: string): Celula => (/^\d+$/.test(v) ? { codigo: v } : v);
/** Número gerado por nós (pode ser negativo, como uma diferença): vai cru, para o Excel somar. */
const numero = (v: string): Celula => (/^-?\d+(,\d+)?$/.test(v) ? { numero: v } : v);
const escrever = (c: Celula) => (typeof c === "string" ? celula(c) : "codigo" in c ? `="${c.codigo}"` : c.numero);

export function planilhaDoLote(
  notas: NotaCalculada[],
  lidas: NotaParaPlanilha[],
  versoes: Versoes,
  premissas?: Premissas,
  cobertura?: Cobertura | null,
  geradoEm = new Date(),
): string {
  // T27: as linhas e os totais vêm do mesmo relatório do PDF (nada é recalculado aqui).
  const r = montarRelatorio({ notas, ...versoes, premissas }, lidas, cobertura ?? null, geradoEm);
  const linhas: Celula[][] = [COLUNAS];
  for (const l of r.linhas) {
    const total = l.calculado ? (l.cbsCentavos ?? 0) + (l.ibsCentavos ?? 0) : undefined;
    linhas.push([
      l.nota.modelo, l.nota.numero, l.nota.serie, dataBR(l.nota.data), l.nota.uf, codigo(l.nota.chave),
      String(l.item), l.descricao, codigo(l.ncm), l.cfop, codigo(l.cClassTrib),
      l.origemClassificacao === "não informada" ? "" : l.origemClassificacao,
      l.baseEstimada ? "estimada" : "informada na nota",
      reais(l.baseCentavos), reais(l.cbsCentavos), reais(l.ibsCentavos), reais(total),
      pct(l.reducaoCbs), pct(l.aliquotaEfetivaCbs),
      l.calculado ? "calculado" : `não calculado: ${l.motivo}`,
      l.memoria ?? "",
    ]);
  }
  const t = r.totais;
  linhas.push([]);
  linhas.push(["Total dos itens calculados", "", "", "", "", "", "", "", "", "", "", "", "", reais(t.baseCentavos), reais(t.cbsCentavos), reais(t.ibsCentavos), reais(t.totalCentavos)]);
  if (premissas)
    linhas.push([
      premissas.itensSugeridos > 0
        ? `RASCUNHO (revisão ${premissas.revisao}): ${premissas.itensSugeridos} itens com classificação sugerida e não confirmada.`
        : `Revisão ${premissas.revisao}: classificações confirmadas pelo usuário em ${premissas.confirmadoEm?.slice(0, 16).replace("T", " ")} (UTC).`,
    ]);
  linhas.push([`Calculadora oficial da Receita Federal (licença MIT) versão ${versoes.versaoMotor}, tabelas ${versoes.versaoTabelaMotor}, tabela de alíquotas ${versoes.versaoTabelaAliquotas}. Simulação: não substitui a apuração oficial.`]);

  // Resumo do período (T27): duas colunas, rótulo e valor.
  linhas.push([]);
  linhas.push(["Resumo do período"]);
  linhas.push(["Empresa", r.empresa]);
  linhas.push(["Período", r.periodo]);
  linhas.push(["Cenário", r.cenario]);
  linhas.push(["Gerado em (UTC)", r.geradoEm.slice(0, 16).replace("T", " ")]);
  linhas.push(["Notas incluídas", String(r.notasIncluidas)]);
  for (const f of r.cobertura?.fora ?? [])
    linhas.push([`Notas fora da soma: ${f.nome}`, `${f.quantidade}${f.numeros.length ? ` (números ${f.numeros.join(", ")}${f.quantidade > f.numeros.length ? "…" : ""})` : ""}`]);
  for (const x of r.cobertura?.pendencias ?? []) linhas.push(["Pendência", `${x.quantidade} × ${x.explicacao}`]);
  for (const x of r.naoCalculados) linhas.push(["Itens não calculados", `${x.quantidade} × ${x.motivo}`]);
  for (const a of r.avisos) linhas.push(["Aviso", a]);
  linhas.push(["Como ler", "Separador ponto e vírgula; valores em reais com vírgula decimal e sem separador de milhar; percentuais sem o símbolo %; datas DD/MM/AAAA; códigos (chave, NCM, cClassTrib) como texto. Campos explicados em docs/relatorio.md."]);
  return "\uFEFF" + linhas.map((l) => l.map(escrever).join(";")).join("\r\n") + "\r\n";
}

export function nomeDaPlanilha(lidas: Pick<NotaLida, "data">[]): string {
  const datas = lidas.map((n) => n.data).filter(Boolean).sort();
  const periodo = datas.length ? (datas[0] === datas.at(-1) ? datas[0] : `${datas[0]}_a_${datas.at(-1)}`) : "notas";
  return `cbs-ibs-${periodo}.csv`;
}

// ---------- Comparação de cenários (T36) ----------

/** Planilha da comparação: os mesmos números, grupos e avisos da tela. Nada é recalculado. */
export function planilhaDaComparacao(c: Comparacao, geradoEm = new Date()): string {
  const linhas: Celula[][] = [];
  linhas.push(["Comparação de cenários"]);
  linhas.push(["Gerado em (UTC)", geradoEm.toISOString().slice(0, 16).replace("T", " ")]);
  linhas.push(["Cenário original", `${c.original.nome} · calculado em ${c.original.calculadoEm.slice(0, 16).replace("T", " ")} (UTC) · ${c.original.versoes}`]);
  linhas.push(["Cenário novo", `${c.alternativo.nome} · calculado em ${c.alternativo.calculadoEm.slice(0, 16).replace("T", " ")} (UTC) · ${c.alternativo.versoes}`]);
  linhas.push([]);
  linhas.push(["", "Original (R$)", "Novo (R$)", "Diferença (R$)"]);
  const o = c.original.totais;
  const r = (v: number) => numero(reais(v));
  const n = c.alternativo.totais;
  linhas.push(["Base", r(o.baseCentavos), r(n.baseCentavos), r(c.diferenca.baseCentavos)]);
  linhas.push(["CBS", r(o.cbsCentavos), r(n.cbsCentavos), r(c.diferenca.cbsCentavos)]);
  linhas.push(["IBS", r(o.ibsCentavos), r(n.ibsCentavos), r(c.diferenca.ibsCentavos)]);
  linhas.push(["CBS + IBS", r(o.totalCentavos), r(n.totalCentavos), r(c.diferenca.totalCentavos)]);
  linhas.push(["Variação de CBS + IBS (%)", c.percentual === null ? (c.semPercentual ?? "") : numero(c.percentual.toFixed(2).replace(".", ","))]);
  linhas.push([]);
  linhas.push(["De onde vem a diferença", "Itens", "Diferença (R$)"]);
  for (const g of c.grupos) linhas.push([g.nome, String(g.itens), r(g.diferencaCentavos)]);
  for (const m of c.mudancasGerais) linhas.push(["O que mudou", m]);
  for (const a of c.avisos) linhas.push(["Aviso", a]);
  linhas.push([]);
  linhas.push(["Documento", "Chave de acesso", "Item", "Descrição", "NCM/NBS", "Grupo", "O que mudou", "CBS + IBS original (R$)", "CBS + IBS novo (R$)", "Diferença (R$)"]);
  for (const i of c.itens) {
    const lado = (l: typeof i.original) => (!l ? "" : l.calculado ? r(l.cbsCentavos + l.ibsCentavos) : `não calculado: ${l.motivo ?? ""}`);
    linhas.push([
      i.documento, codigo(i.chave), String(i.item), i.descricao, codigo(i.ncm), NOME_DO_GRUPO[i.grupo], mudancasDoItem(i),
      lado(i.original), lado(i.alternativo), i.diferencaCentavos === null ? "não comparável" : r(i.diferencaCentavos),
    ]);
  }
  linhas.push([]);
  linhas.push(["Como ler", "Diferença = novo − original. Os grupos somam a diferença total. Notas que só existem num cenário são vendas diferentes, não efeito de premissa nem da reforma. Simulação com a calculadora oficial da Receita Federal (licença MIT): não substitui a apuração oficial."]);
  return "﻿" + linhas.map((l) => l.map(escrever).join(";")).join("\r\n") + "\r\n";
}
