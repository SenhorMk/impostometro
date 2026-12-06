import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculoLote, calculoManual, feitoComOutraTabela, LIMITE_DETALHE_BYTES, linhaDoTempo, mesDeReferencia, paraCentavos,
  cenarioDoHistorico, planilhaDoHistorico, tamanhoJson, type CalculoSalvo, type DetalheXml,
} from "./historico.ts";
import type { NotaCalculada } from "./lote.ts";
import type { NotaLida } from "./nfe.ts";
import type { ResultadoCalculo } from "./tipos.ts";
import { compararCenarios } from "./cenarios.ts";

const parte = (valor: number) => ({ aliquota: 1, reducao: 0, aliquotaEfetiva: 1, valor });
const ok: ResultadoCalculo = {
  ok: true,
  estado: "CALCULADO",
  base: 1000,
  cbs: parte(112.0),
  ibsEstadual: parte(0.9),
  ibsMunicipal: parte(0.1),
  ibsTotal: 1.0,
  total: 113.0,
  percentualSobreVenda: 11.3,
  semAliquota: false,
  dataFatoGerador: "2027-01-01",
  versaoMotor: "1.2.3",
  versaoTabelaMotor: "V123",
  versaoTabelaAliquotas: "2027-01",
  periodoAliquotas: { id: "2027", status: "provisorio", explicacaoCbs: "", explicacaoIbs: "", fontes: [] },
};

test("centavos sem erro de ponto flutuante", () => {
  assert.equal(paraCentavos(0.1 + 0.2), 30);
  assert.equal(paraCentavos(42.24), 4224);
  assert.equal(paraCentavos(1234567.89), 123456789);
});

test("simulação manual guarda totais, versões e o resultado inteiro", () => {
  const c = calculoManual(ok, "Restaurante", "São Paulo/SP")!;
  assert.equal(c.origem, "manual");
  assert.equal(c.titulo, "Restaurante · São Paulo/SP");
  assert.deepEqual([c.base_centavos, c.cbs_centavos, c.ibs_centavos], [100000, 11200, 100]);
  assert.deepEqual([c.versao_motor, c.versao_tabela_motor, c.versao_tabela_aliquotas], ["1.2.3", "V123", "2027-01"]);
  assert.equal(c.detalhe?.tipo, "manual");
  assert.deepEqual([c.periodo_inicio, c.periodo_fim], ["2027-01-01", "2027-01-01"]);
});

test("erro de cálculo não vai para o histórico", () => {
  assert.equal(calculoManual({ ok: false, estado: "FALHA_TECNICA", mensagem: "x" }, "a", "b"), null);
});

const nota = (chave: string, data: string, base: number, cbs: number, ibs: number, erros = 0): [NotaCalculada, NotaLida] => [
  { chave, dataCalculo: data, itens: [], totais: { baseCentavos: base, cbsCentavos: cbs, ibsCentavos: ibs, itensCalculados: 2, itensComErro: erros } },
  { arquivo: "segredo.xml", chave, modelo: "NF-e", numero: "1", serie: "1", data, municipio: 3550308, uf: "SP", itens: [], avisos: ["x"], emitente: "00000000000000", autorizacao: { situacao: "sem_protocolo" } },
];

test("lote soma as notas, mostra o período e não guarda nome de arquivo", () => {
  const [a, la] = nota("A", "2027-01-05", 10000, 1120, 10);
  const [b, lb] = nota("B", "2027-01-20", 5000, 560, 5, 1);
  const c = calculoLote({ notas: [a, b], lidas: [la, lb], versaoMotor: "1.2.3", versaoTabelaMotor: "V1", versaoTabelaAliquotas: "2027-01" })!;
  assert.equal(c.origem, "xml");
  assert.equal(c.titulo, "2 notas de XML · 05/01/2027 a 20/01/2027");
  assert.deepEqual([c.base_centavos, c.cbs_centavos, c.ibs_centavos, c.itens_calculados, c.itens_com_erro], [15000, 1680, 15, 4, 1]);
  assert.ok(c.detalhe && c.detalhe.tipo === "xml");
  assert.ok(!JSON.stringify(c.detalhe).includes("segredo.xml"));
  assert.deepEqual([c.periodo_inicio, c.periodo_fim], ["2027-01-05", "2027-01-20"]);
});

test("lote enorme guarda só os totais", () => {
  const [a, la] = nota("A", "2027-01-05", 1, 1, 1);
  la.itens = [{ numero: 1, descricao: "x".repeat(LIMITE_DETALHE_BYTES), ncm: "", cfop: "", quantidade: "1", unidade: "UN", baseCentavos: 1, origemBase: "estimada", cst: null, cClassTrib: null }];
  const c = calculoLote({ notas: [a], lidas: [la], versaoMotor: "1", versaoTabelaMotor: "V1", versaoTabelaAliquotas: "x" })!;
  assert.equal(c.detalhe, null);
  assert.equal(c.titulo, "1 nota de XML · 05/01/2027");
});

test("tamanho em bytes conta acentos", () => {
  assert.equal(tamanhoJson("é"), 4); // aspas + 2 bytes
});

test("lote vazio ou sem versão não é guardado", () => {
  assert.equal(calculoLote({ notas: [], lidas: [], versaoMotor: "1", versaoTabelaMotor: "V", versaoTabelaAliquotas: "x" }), null);
});

/* T43 · linha do tempo */

const salvo = (id: string, extra: Partial<CalculoSalvo> = {}): CalculoSalvo => ({
  id, criado_em: "2027-03-10T15:00:00Z", origem: "xml", titulo: `lote ${id}`,
  base_centavos: 10000, cbs_centavos: 1120, ibs_centavos: 10, itens_calculados: 1, itens_com_erro: 0,
  versao_motor: "1.2.3", versao_tabela_motor: "V1", versao_tabela_aliquotas: "2027-01",
  periodo_inicio: "2027-02-01", periodo_fim: "2027-02-28", anotacao: null, ...extra,
});

test("mês de referência: o das vendas; sem período, o do cálculo no horário de Brasília", () => {
  assert.deepEqual(mesDeReferencia(salvo("a")), { mes: "2027-02", peloPeriodo: true });
  // 01/03 às 01h UTC ainda é 28/02 em Brasília
  assert.deepEqual(mesDeReferencia({ periodo_inicio: null, criado_em: "2027-03-01T01:00:00Z" }), { mes: "2027-02", peloPeriodo: false });
});

test("linha do tempo soma por mês, do mais recente ao mais antigo, e avisa o que pode enganar", () => {
  const meses = linhaDoTempo([
    salvo("a"),
    salvo("b", { titulo: "outro", versao_tabela_aliquotas: "2027-06", itens_com_erro: 2 }),
    salvo("c", { periodo_inicio: "2027-01-30", periodo_fim: "2027-02-02" }),
    salvo("d", { periodo_inicio: null, periodo_fim: null, criado_em: "2027-04-02T12:00:00Z" }),
  ]);
  assert.deepEqual(meses.map((m) => m.mes), ["2027-04", "2027-02", "2027-01"]);
  const fev = meses[1];
  assert.equal(fev.rotulo, "fevereiro de 2027");
  assert.deepEqual([fev.base_centavos, fev.cbs_centavos, fev.ibs_centavos, fev.itens_com_erro], [20000, 2240, 20, 2]);
  assert.deepEqual(fev.versoes_aliquotas, ["2027-01", "2027-06"]);
  assert.equal(meses[2].algum_com_varios_meses, true);
  assert.equal(meses[0].algum_pela_data_do_calculo, true);
  assert.equal(fev.algum_pela_data_do_calculo, false);
});

test("cálculos com mesmo título e mesmos valores no mês são marcados como possíveis repetidos", () => {
  const [m] = linhaDoTempo([salvo("a", { titulo: "igual" }), salvo("b", { titulo: "igual" }), salvo("c")]);
  assert.deepEqual(m.possiveis_repetidos, ["a", "b"]);
  assert.equal(m.cbs_centavos, 3360); // a soma conta os dois, e a tela avisa
});

test("aviso de tabela de alíquotas diferente da atual", () => {
  assert.equal(feitoComOutraTabela(salvo("a"), "2027-01"), false);
  assert.equal(feitoComOutraTabela(salvo("a"), "2027-06"), true);
});

test("planilha do histórico: mesmos centavos, versões, anotação protegida e aviso de simulação", () => {
  const csv = planilhaDoHistorico([salvo("a", { anotacao: "=HYPERLINK(1)" }), salvo("b", { criado_em: "2027-01-01T12:00:00Z", origem: "manual", titulo: "Bar; centro" })]);
  assert.ok(csv.startsWith("\uFEFF"));
  const linhas = csv.split("\r\n");
  assert.match(linhas[0], /^\uFEFFMês de referência;Feito em;Origem/);
  assert.match(linhas[1], /Simulação manual;"Bar; centro";01\/02\/2027;28\/02\/2027;100,00;11,20;0,10;11,30;1;0;1\.2\.3;V1;2027-01;$/);
  assert.match(linhas[2], /;'=HYPERLINK\(1\)$/);
  assert.match(csv, /não é escrituração nem apuração oficial/);
});

test("T60: planilha com a coluna Empresa (nome protegido contra fórmula) só quando pedida", () => {
  const nomes: Record<string, string> = { e1: "Padaria · 11.222.333/0001-81", e2: "=Mercado" };
  const csv = planilhaDoHistorico([salvo("a", { empresa_id: "e1" }), salvo("b", { empresa_id: "e2", criado_em: "2027-01-01T12:00:00Z" })], (c) => nomes[c.empresa_id ?? ""] ?? "Sem empresa");
  const linhas = csv.split("\r\n");
  assert.match(linhas[0], /^\uFEFFEmpresa;Mês de referência;/);
  assert.match(linhas[1], /^'=Mercado;/);
  assert.match(linhas[2], /^Padaria · 11\.222\.333\/0001-81;/);
  assert.doesNotMatch(planilhaDoHistorico([salvo("a", { empresa_id: "e1" })]), /Empresa;/);
});

test("T36: dois cálculos salvos viram cenários comparáveis, com a versão de cada um", () => {
  const item = { numero: 1, descricao: "x", ncm: "61091000", cfop: "5102", quantidade: "1", unidade: "UN", baseCentavos: 10000, origemBase: "nota" as const, cst: null, cClassTrib: "000001" };
  const detalhe = (cbs: number): DetalheXml => ({
    tipo: "xml",
    notas: [{ chave: "A", dataCalculo: "2027-02-10", itens: [{ numero: 1, estado: "CALCULADO", ok: true, baseCentavos: 10000, cbsCentavos: cbs, ibsCentavos: 10 }], totais: { baseCentavos: 10000, cbsCentavos: cbs, ibsCentavos: 10, itensCalculados: 1, itensComErro: 0 } }],
    lidas: [{ chave: "A", modelo: "NF-e", numero: "1", serie: "1", data: "2027-02-10", municipio: 3550308, uf: "SP", itens: [item] }],
  });
  const antigo = cenarioDoHistorico(salvo("a", { criado_em: "2027-03-01T12:00:00Z" }), detalhe(1120));
  const novo = cenarioDoHistorico(salvo("b", { versao_motor: "1.3.0" }), detalhe(1100));
  assert.equal(antigo.nome, "Cálculo de 01/03/2027");
  const c = compararCenarios(antigo, novo);
  assert.equal(c.diferenca.totalCentavos, -20);
  assert.deepEqual(c.grupos.map((g) => g.grupo), ["versao"]);
  assert.match(c.mudancasGerais[0], /calculadora 1\.2\.3.*→.*calculadora 1\.3\.0/);
});
