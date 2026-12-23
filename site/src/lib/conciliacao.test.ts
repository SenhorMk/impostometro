/**
 * T69: conciliação (imposto destacado na nota × calculado), pedidos de aprovação e pendências.
 * Sem banco: fonte falsa. Os números "calculados" vêm sempre da calculadora (porte).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { acompanharPendencias, conciliarNotas, importarXml, pedirAprovacao, verAprovacoes, type ContextoConta, type FonteDaConta } from "./agentes-conta.ts";
import { PERMISSOES_PADRAO } from "./agentes-permissoes.ts";
import { dadosValidos, lerDecisao, resumoGuardar, situacaoAgora, type AprovacaoSalva, type NovaAprovacao } from "./aprovacoes.ts";
import { conciliar, conciliarItem, TOLERANCIA_CENTAVOS } from "./conciliacao.ts";
import type { EmpresaSalva } from "./empresas.ts";
import type { CalculoSalvo, DetalheXml, NovoCalculo } from "./historico.ts";
import { lerNota } from "./nfe.ts";

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), "exemplos-nfe");
const xmlVenda = readFileSync(path.join(pasta, "nfe-venda.xml"), "utf8");
/** A NF-e de exemplo com o destaque da reforma no item 2 (arroz). */
const comDestaque = (cbs: string, ibs: string) =>
  xmlVenda.replace("<gIBSCBS><vBC>90.00</vBC></gIBSCBS>", `<gIBSCBS><vBC>90.00</vBC><vIBS>${ibs}</vIBS><gCBS><pCBS>0.00</pCBS><vCBS>${cbs}</vCBS></gCBS></gIBSCBS>`);

const LOJA: EmpresaSalva = { id: "33333333-3333-4333-8333-333333333333", apelido: "Loja", uf: "SP", municipio: 3550308, regime: "regular", cnpj: "00000000000000", razao_social: null } as unknown as EmpresaSalva;

function fonteFalsa() {
  const guardados: (CalculoSalvo & { detalhe: DetalheXml | null })[] = [];
  const pedidos: (AprovacaoSalva & { dados: unknown })[] = [];
  const fonte: FonteDaConta = {
    empresas: async () => [LOJA],
    calculosXml: async () => guardados.map((g) => ({ ...g, detalhe: undefined }) as unknown as CalculoSalvo).reverse(),
    detalhes: async (ids) => new Map(guardados.filter((g) => ids.includes(g.id)).map((g) => [g.id, g.detalhe])),
    guardar: async (novo: NovoCalculo) => {
      const id = `00000000-0000-4000-8000-00000000000${guardados.length + 1}`;
      guardados.push({ ...novo, id, criado_em: `2027-03-1${guardados.length}T12:00:00Z`, detalhe: novo.detalhe as DetalheXml | null });
      return { id };
    },
    aprovacoes: async () => [...pedidos].reverse(),
    pedirAprovacao: async (nova: NovaAprovacao) => {
      const id = `aaaaaaaa-0000-4000-8000-00000000000${pedidos.length + 1}`;
      pedidos.push({ id, ...nova, situacao: "pendente", assistente: "teste", motivo: null, criada_em: "2027-04-10T12:00:00Z", vence_em: "2027-04-17T12:00:00Z", decidida_em: null });
      return { id, vence_em: "2027-04-17T12:00:00Z" };
    },
  };
  return { fonte, guardados, pedidos };
}
const ctxCom = (fonte: FonteDaConta, extra: Partial<ContextoConta["permissoes"]> = {}): ContextoConta => ({
  fonte,
  permissoes: { ...PERMISSOES_PADRAO, ...extra },
  acessoImportacao: async () => ({ status: 200, situacao: "teste", limiteNotas: 50, mensagem: "" }),
  agora: new Date("2027-04-10T12:00:00Z"),
});

test("nfe: lê a CBS e o IBS destacados (NF-e por item e NFS-e nacional pelo total); sem destaque, nada é inventado", () => {
  const r = lerNota("venda.xml", comDestaque("8.10", "0.09"));
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.nota.itens[0].destacado, undefined, "item sem grupo IBSCBS não ganha zero");
  assert.deepEqual(r.nota.itens[1].destacado, { cbsCentavos: 810, ibsCentavos: 9 });

  const nfse = readFileSync(path.join(pasta, "nfse-nacional.xml"), "utf8").replace(
    "<totCIBS><vTotNF>980.00</vTotNF></totCIBS>",
    "<totCIBS><vTotNF>1068.20</vTotNF><gIBS><vIBSTot>0.98</vIBSTot></gIBS><gCBS><vCBS>86.24</vCBS></gCBS></totCIBS>",
  );
  const s = lerNota("servico.xml", nfse);
  assert.ok(s.ok);
  if (s.ok) assert.deepEqual(s.nota.itens[0].destacado, { cbsCentavos: 8624, ibsCentavos: 98 });
  const semNada = lerNota("servico.xml", readFileSync(path.join(pasta, "nfse-nacional.xml"), "utf8"));
  assert.ok(semNada.ok && semNada.nota.itens[0].destacado === undefined);
});

test("conciliação: confere até 1 centavo, diferente acima, antes de 1º/3/2027 não é comparado", () => {
  const item = { numero: 1, descricao: "x", classificacao: "000001", ok: true, cbsCentavos: 1000, ibsCentavos: 10 };
  assert.equal(conciliarItem({ ...item, destacado: { cbsCentavos: 1000 - TOLERANCIA_CENTAVOS, ibsCentavos: 10 } }, "2027-03-05").situacao, "confere");
  const dif = conciliarItem({ ...item, destacado: { cbsCentavos: 990, ibsCentavos: 10 } }, "2027-03-05");
  assert.equal(dif.situacao, "diferente");
  assert.deepEqual(dif.diferenca, { cbsCentavos: 10, ibsCentavos: 0 });
  assert.equal(conciliarItem({ ...item, destacado: { cbsCentavos: 90, ibsCentavos: 10 } }, "2026-11-05").situacao, "ano_de_teste");
  // Adiamento do STF (21/12/2026): janeiro e fevereiro de 2027 seguem o ano de teste.
  assert.equal(conciliarItem({ ...item, destacado: { cbsCentavos: 90, ibsCentavos: 10 } }, "2027-02-26").situacao, "ano_de_teste");
  assert.equal(conciliarItem(item, "2027-03-05").situacao, "sem_destaque");
  assert.equal(conciliarItem({ ...item, ok: false, destacado: { cbsCentavos: 1, ibsCentavos: 1 } }, "2027-03-05").situacao, "nao_calculado");

  const r = conciliar([
    { chave: "a", modelo: "NF-e", numero: "1", data: "2027-03-05", itens: [{ ...item, destacado: { cbsCentavos: 990, ibsCentavos: 10 } }] },
    { chave: "b", modelo: "NF-e", numero: "2", data: "2026-12-05", itens: [{ ...item, destacado: { cbsCentavos: 90, ibsCentavos: 10 } }] },
  ]);
  assert.equal(r.contagem.diferente, 1);
  assert.equal(r.contagem.ano_de_teste, 1);
  assert.deepEqual(r.comparado.diferenca, { cbsCentavos: 10, ibsCentavos: 0 });
  assert.equal(r.destacadoAnoDeTeste.cbsCentavos, 90);
});

test("conciliar_notas: destaque igual ao da calculadora confere; com 5 centavos a mais na nota, aparece a diferença", async () => {
  const { fonte } = fonteFalsa();
  const ctx = ctxCom(fonte);
  // 1. Quanto a calculadora dá para o arroz (item 2)?
  const calc = await importarXml({ arquivos: [{ nome: "v.xml", xml: xmlVenda }] }, ctx);
  assert.ok(calc.ok);
  if (!calc.ok) return;
  const arroz = calc.notas[0].itens.find((i) => i.numero === 2)!;
  assert.ok(arroz.calculado);
  const cbs = (arroz as { cbsCentavos: number }).cbsCentavos;
  const ibs = (arroz as { ibsCentavos: number }).ibsCentavos;
  const reais = (c: number) => (c / 100).toFixed(2);

  const igual = await conciliarNotas({ arquivos: [{ xml: comDestaque(reais(cbs), reais(ibs)) }] }, ctx);
  assert.ok(igual.ok);
  if (!igual.ok) return;
  assert.equal(igual.contagem.confere, 1);
  assert.equal(igual.comparado.itens, 1);
  assert.deepEqual(igual.comparado.diferenca, { cbsCentavos: 0, ibsCentavos: 0 });

  const menos = await conciliarNotas({ arquivos: [{ xml: comDestaque(reais(cbs + 5), reais(ibs)) }] }, ctx);
  assert.ok(menos.ok);
  if (!menos.ok) return;
  assert.equal(menos.contagem.diferente, 1);
  assert.deepEqual(menos.comparado.diferenca, { cbsCentavos: -5, ibsCentavos: 0 }, "diferença = calculado − destacado");
});

test("conciliar_notas lê o destaque guardado no histórico", async () => {
  const { fonte } = fonteFalsa();
  await importarXml({ arquivos: [{ xml: comDestaque("1.00", "1.00") }], empresa: "Loja", guardar: true }, ctxCom(fonte, { guardar: true }));
  const r = await conciliarNotas({ mes: "2027-03" }, ctxCom(fonte));
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.contagem.diferente, 1);
});

test("pedir_aprovacao: cria o pedido sem mudar a conta; ver_aprovacoes mostra a situação", async () => {
  const { fonte, guardados, pedidos } = fonteFalsa();
  const ctx = ctxCom(fonte); // guardar desligado (padrão)
  const semEmpresa = await pedirAprovacao({ acao: "guardar_importacao", arquivos: [{ xml: xmlVenda }] }, ctx);
  assert.equal(semEmpresa.ok, false);
  const r = await pedirAprovacao({ acao: "guardar_importacao", arquivos: [{ xml: xmlVenda }], empresa: "Loja" }, ctx);
  assert.ok(r.ok);
  assert.equal(guardados.length, 0, "nada é guardado antes da aprovação");
  assert.equal(pedidos.length, 1);
  assert.equal(pedidos[0].empresa_id, LOJA.id);
  assert.ok(dadosValidos("guardar_importacao", pedidos[0].dados));
  assert.match(pedidos[0].resumo, /Loja/);

  const desconhecida = await pedirAprovacao({ acao: "apagar_tudo" }, ctx);
  assert.equal(desconhecida.ok, false);
  const apagarInexistente = await pedirAprovacao({ acao: "apagar_calculo", calculoId: "00000000-0000-4000-8000-000000000009" }, ctx);
  assert.equal(apagarInexistente.ok, false);

  const ver = await verAprovacoes({}, ctx);
  assert.ok(ver.ok);
  if (ver.ok) assert.equal(ver.pedidos[0].situacao, "pendente");
  const vencido = await verAprovacoes({}, { ...ctx, agora: new Date("2027-05-01T00:00:00Z") });
  if (vencido.ok) assert.equal(vencido.pedidos[0].situacao, "vencida");
});

test("acompanhar_pendencias: junta pedidos esperando, diferenças e meses sem nota, em ordem de prioridade", async () => {
  const { fonte } = fonteFalsa();
  await importarXml({ arquivos: [{ xml: comDestaque("1.00", "1.00") }], empresa: "Loja", guardar: true }, ctxCom(fonte, { guardar: true }));
  await pedirAprovacao({ acao: "guardar_importacao", arquivos: [{ xml: xmlVenda }], empresa: "Loja" }, ctxCom(fonte));
  const r = await acompanharPendencias({}, ctxCom(fonte));
  assert.ok(r.ok);
  if (!r.ok) return;
  const tipos = r.pendencias.map((p) => p.tipo);
  assert.ok(tipos.includes("aprovacao_esperando"), tipos.join(", "));
  assert.ok(tipos.includes("conciliacao_diferente"));
  assert.ok(tipos.includes("mes_sem_notas"), "fevereiro não tem nota (abril é o mês atual e não conta)");
  assert.equal(r.pendencias[0].prioridade, "alta");
  const desligada = await acompanharPendencias({}, ctxCom(fonte, { ferramentas: { ...PERMISSOES_PADRAO.ferramentas, acompanhar_pendencias: false } }));
  assert.equal(desligada.ok, false);
});

test("aprovações: decisão, situação vencida e resumo", () => {
  assert.ok("erro" in lerDecisao({ id: "x", decisao: "aprovar" }));
  assert.ok("erro" in lerDecisao({ id: "aaaaaaaa-0000-4000-8000-000000000001", decisao: "talvez" }));
  assert.deepEqual(lerDecisao({ id: "aaaaaaaa-0000-4000-8000-000000000001", decisao: "recusar" }), { id: "aaaaaaaa-0000-4000-8000-000000000001", decisao: "recusar" });
  assert.equal(situacaoAgora({ situacao: "pendente", vence_em: "2027-01-01T00:00:00Z" }, new Date("2027-01-02")), "vencida");
  assert.equal(situacaoAgora({ situacao: "aprovada", vence_em: "2027-01-01T00:00:00Z" }, new Date("2027-01-02")), "aprovada");
  assert.equal(dadosValidos("apagar_calculo", { calculoId: "x" }), false);
  assert.equal(dadosValidos("guardar_importacao", {}), false);
  const resumo = resumoGuardar({ titulo: "2 notas", cbs_centavos: 1000, ibs_centavos: 50, itens_com_erro: 1 } as NovoCalculo, "Loja");
  assert.match(resumo, /R\$\s?10,50/);
  assert.match(resumo, /1 itens não calculados/);
});
