/**
 * Testes da leitura de XML de NF-e/NFC-e (T16) e de NFS-e nacional (T25). Notas fictícias em exemplos-nfe/.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { centavos, codigoDoItem, lerNota } from "./nfe.ts";
import { pedidoDaNota, juntarResultado } from "./lote-pedidos.ts";
import { prepararAnalise } from "./preparo.ts";
import { aplicarClassificacoes, contextoDoItem, contextoLegivel, precisaClassificar } from "./premissas.ts";

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), "exemplos-nfe");
const ler = (nome: string) => lerNota(nome, readFileSync(path.join(pasta, nome), "utf8"));

test("centavos: sem arredondar pelo caminho", () => {
  assert.equal(centavos("100.00"), 10000);
  assert.equal(centavos("0.1"), 10);
  assert.equal(centavos("5.5"), 550);
  assert.equal(centavos("39.90"), 3990);
  assert.equal(centavos(""), 0);
  assert.throws(() => centavos("1.234"));
});

test("NF-e de venda com protocolo: dados da nota e dos itens", () => {
  const r = ler("nfe-venda.xml");
  assert.ok(r.ok);
  const n = r.nota;
  assert.equal(n.modelo, "NF-e");
  assert.equal(n.numero, "123");
  assert.equal(n.data, "2027-03-10");
  assert.equal(n.municipio, 3550308);
  assert.equal(n.uf, "SP");
  assert.equal(n.chave, "35270100000000000000550010000001231000001230");
  assert.equal(n.itens.length, 2);
  // item 1: sem grupo IBSCBS → base estimada = 100,00 + 10,00 de frete − 5,50 de desconto
  assert.deepEqual(
    { ...n.itens[0] },
    { numero: 1, descricao: "Camiseta de algodão", ncm: "61091000", cfop: "5102", quantidade: "2.0000", unidade: "UN", baseCentavos: 10450, origemBase: "estimada", cst: null, cClassTrib: null },
  );
  // item 2: a nota já traz a base e a classificação da reforma
  assert.equal(n.itens[1].baseCentavos, 9000);
  assert.equal(n.itens[1].origemBase, "nota");
  assert.equal(n.itens[1].cClassTrib, "200003");
  assert.equal(n.itens[1].cst, "200");
  // nada do cliente final é guardado
  assert.ok(!JSON.stringify(n).includes("Cliente que deve ser ignorado"));
});

test("NFC-e sem protocolo", () => {
  const r = ler("nfce-venda.xml");
  assert.ok(r.ok);
  assert.equal(r.nota.modelo, "NFC-e");
  assert.equal(r.nota.uf, "RJ");
  assert.equal(r.nota.itens[0].baseCentavos, 3990);
});

test("recusa nota de entrada, NFS-e de prefeitura (ABRASF) e arquivo que não é XML", () => {
  const entrada = ler("nfe-entrada.xml");
  assert.ok(!entrada.ok && /entrada/.test(entrada.motivo));
  const nfse = ler("nfse-abrasf.xml");
  assert.ok(!nfse.ok && /padrão próprio da prefeitura/.test(nfse.motivo));
  const lixo = lerNota("foto.xml", "isto não é xml <<<");
  assert.ok(!lixo.ok);
});

// ---------------------------------------------------------------- T25: NFS-e nacional

test("NFS-e nacional com o grupo IBSCBS: base, classificação e município vêm da nota", () => {
  const r = ler("nfse-nacional.xml");
  assert.ok(r.ok, !r.ok ? r.motivo : "");
  const n = r.nota;
  assert.equal(n.modelo, "NFS-e");
  assert.equal(n.chave, "35503081234567800019000000000000012271200000000001");
  assert.equal(n.numero, "12");
  assert.equal(n.serie, "");
  assert.equal(n.data, "2027-03-10");
  assert.equal(n.municipio, 3550308);
  assert.equal(n.uf, "SP");
  assert.equal(n.emitente, "12345678000190");
  assert.deepEqual(n.autorizacao, { situacao: "autorizada", codigo: "100" });
  assert.deepEqual(n.avisos, []);
  assert.equal(n.itens.length, 1);
  assert.deepEqual(
    { ...n.itens[0] },
    {
      numero: 1,
      descricao: "Serviços de desenvolvimento de software sob encomenda",
      ncm: "",
      nbs: "115021000",
      cfop: "",
      quantidade: "1",
      unidade: "UN",
      baseCentavos: 98000, // IBSCBS/valores/vBC = 1.000,00 − 20,00 de ISS
      origemBase: "nota",
      cst: "000",
      cClassTrib: "000001",
    },
  );
  assert.deepEqual(codigoDoItem(n.itens[0]), { tipo: "NBS", codigo: "115021000" });
});

test("NFS-e: nada do tomador nem do texto livre do serviço é guardado (LGPD)", () => {
  const r = ler("nfse-nacional.xml");
  assert.ok(r.ok);
  const json = JSON.stringify(r.nota);
  assert.ok(!json.includes("Cliente que deve ser ignorado"));
  assert.ok(!json.includes("11111111111"));
  assert.ok(!json.includes("contrato 42"));
});

test("NFS-e sem grupo IBSCBS: base estimada pela regra da Sefin Nacional, competência e avisos", () => {
  const r = ler("nfse-nacional-simples.xml");
  assert.ok(r.ok, !r.ok ? r.motivo : "");
  const n = r.nota;
  // vServ 500,00 − desconto incondicionado 50,00 − ISS 22,50
  assert.equal(n.itens[0].baseCentavos, 42750);
  assert.equal(n.itens[0].origemBase, "estimada");
  assert.equal(n.itens[0].cClassTrib, null);
  assert.equal(n.itens[0].descricao, "Fisioterapia."); // sem xNBS, usa a descrição oficial da lista nacional
  assert.equal(n.data, "2027-03-31", "o mês da NFS-e é o da competência, não o da emissão (02/04)");
  assert.equal(n.emitente, "12345678900");
  assert.equal(n.uf, "RJ");
  assert.ok(n.avisos.some((a) => /ambiente de testes/.test(a)));
  assert.ok(n.avisos.some((a) => /Simples Nacional/.test(a)));
});

test("NFS-e: classificação por NBS (sem CFOP) e pedido para a calculadora com NBS, sem NCM", () => {
  const r = ler("nfse-nacional-simples.xml");
  assert.ok(r.ok);
  const item = r.nota.itens[0];
  assert.ok(precisaClassificar(item));
  assert.equal(contextoDoItem(item), "123019900|sem CFOP");
  assert.equal(contextoLegivel(contextoDoItem(item)), "NBS 123019900 (serviço)");
  const [comClassificacao] = aplicarClassificacoes([r.nota], () => "000001", true);
  assert.equal(comClassificacao.itens[0].origemClassificacao, "confirmada");
  const pedido = pedidoDaNota(comClassificacao, 0);
  assert.deepEqual(pedido.itens, [{ numero: 1, ncm: "", nbs: "123019900", baseCentavos: 42750, quantidade: "1", unidade: "UN", cClassTrib: "000001" }]);
  assert.equal(pedido.municipio, 3304557);
  assert.equal(pedido.data, "2027-03-31");
});

test("NFS-e sem código NBS: não vai para a calculadora e aparece como não calculado, com o motivo", () => {
  const xml = readFileSync(path.join(pasta, "nfse-nacional-simples.xml"), "utf8").replace("<cNBS>123019900</cNBS>", "");
  const r = lerNota("sem-nbs.xml", xml);
  assert.ok(r.ok);
  assert.equal(pedidoDaNota(r.nota, 0).itens.length, 0);
  const final = juntarResultado(r.nota, null);
  assert.equal(final.itens[0].ok, false);
  assert.match(final.itens[0].mensagem ?? "", /código NBS/);
});

test("NFS-e: evento de cancelamento tira a nota da soma", () => {
  const nota = ler("nfse-nacional.xml");
  const evento = ler("nfse-cancelamento.xml");
  assert.ok(nota.ok);
  assert.ok(!evento.ok && evento.evento);
  assert.deepEqual(
    { ...evento.evento },
    { arquivo: "nfse-cancelamento.xml", chave: nota.nota.chave, tipo: "101101", descricao: "Cancelamento de NFS-e", cancelamento: true },
  );
  const p = prepararAnalise({ lidas: [nota.nota], eventos: [evento.evento], limiteNotas: 10 });
  assert.equal(p.aceitas.length, 0);
  assert.equal(p.fora[0].motivo, "cancelada");
});

test("NFS-e: recusa prestação no exterior sem município e nota sem DPS", () => {
  const exterior = readFileSync(path.join(pasta, "nfse-nacional-simples.xml"), "utf8")
    .replace("<cLocIncid>3304557</cLocIncid>", "")
    .replace("<cLocPrestacao>3304557</cLocPrestacao>", "<cPaisPrestacao>US</cPaisPrestacao>");
  const r1 = lerNota("exterior.xml", exterior);
  assert.ok(!r1.ok && /exterior/.test(r1.motivo));
  const r2 = lerNota("so-cabecalho.xml", '<NFSe xmlns="http://www.sped.fazenda.gov.br/nfse"><infNFSe Id="NFS1"><nNFSe>1</nNFSe></infNFSe></NFSe>');
  assert.ok(!r2.ok && /DPS/.test(r2.motivo));
});

test("NFS-e e NF-e juntas no mesmo lote: cada uma com o seu código", () => {
  const nfe = ler("nfe-venda.xml");
  const nfse = ler("nfse-nacional.xml");
  assert.ok(nfe.ok && nfse.ok);
  assert.deepEqual(codigoDoItem(nfe.nota.itens[0]), { tipo: "NCM", codigo: "61091000" });
  const pedido = pedidoDaNota(nfe.nota, 0);
  assert.ok(pedido.itens.every((i) => i.nbs === undefined && /^\d{8}$/.test(i.ncm)));
});
