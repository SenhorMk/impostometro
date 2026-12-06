/**
 * Testes da leitura da foto da nota (T60): só a parte que entende o texto do OCR e dos códigos.
 * Chaves e notas FICTÍCIAS (CNPJ inventado), com dígito verificador calculado.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  acharChaves,
  acharItens,
  acharValorTotal,
  centavosDeReais,
  chaveValida,
  digitoChave,
  interpretarNota,
  lerValorTotal,
  lerChave,
  lerCodigo,
  reaisParaCampo,
} from "./leitura-nota.ts";

const CHAVE_NFE = "35270312345678000195550010000045671000001236";
const CHAVE_NFCE = "35270312345678000195650010000000891000000455";

test("dígito verificador da chave (módulo 11)", () => {
  assert.equal(digitoChave(CHAVE_NFE.slice(0, 43)), 6);
  assert.equal(digitoChave(CHAVE_NFCE.slice(0, 43)), 5);
  assert.ok(chaveValida(CHAVE_NFE));
  // um dígito trocado = chave recusada (nunca "corrigida")
  assert.ok(!chaveValida(CHAVE_NFE.slice(0, 43) + "7"));
  assert.ok(!chaveValida(CHAVE_NFE.replace("4567", "4568")));
  // estado, mês e modelo impossíveis
  assert.ok(!chaveValida("99" + CHAVE_NFE.slice(2)));
  assert.ok(!chaveValida(CHAVE_NFE.slice(0, 43)));
});

test("partes da chave", () => {
  assert.deepEqual(lerChave(CHAVE_NFE), {
    chave: CHAVE_NFE,
    uf: "SP",
    mes: "2027-03",
    documentoEmitente: "12345678000195",
    modelo: "NF-e",
    serie: "1",
    numero: "4567",
  });
  assert.equal(lerChave(CHAVE_NFCE)?.modelo, "NFC-e");
  assert.equal(lerChave("123"), null);
});

test("acha a chave no texto do DANFE, em blocos de 4, com letras trocadas pelo OCR", () => {
  const blocos = CHAVE_NFE.match(/.{4}/g)!.join(" ");
  assert.equal(acharChaves(`CHAVE DE ACESSO\n${blocos}\nConsulta de autenticidade`)[0]?.chave, CHAVE_NFE);
  // O no lugar de 0 e l no lugar de 1
  const sujo = blocos.replace("0001", "OOOl");
  assert.equal(acharChaves(`CHAVE DE ACESSO ${sujo}`)[0]?.chave, CHAVE_NFE);
  // chave quebrada em duas linhas
  assert.equal(acharChaves(`${blocos.slice(0, 29)}\n${blocos.slice(30)}`)[0]?.chave, CHAVE_NFE);
  // chave com um dígito errado: não acha nada
  assert.deepEqual(acharChaves(blocos.replace("1236", "1238")), []);
});

test("QR code da NFC-e: online (só a chave) e contingência (com o valor)", () => {
  const online = lerCodigo(`https://www.nfce.fazenda.sp.gov.br/qrcode?p=${CHAVE_NFCE}|2|1|1|ABCDEF0123456789`);
  assert.equal(online.chave?.chave, CHAVE_NFCE);
  assert.equal(online.valorCentavos, null);
  const offline = lerCodigo(`https://www.nfce.fazenda.sp.gov.br/qrcode?p=${CHAVE_NFCE}|2|1|15|39.90|6a6f|1|ABCDEF`);
  assert.equal(offline.valorCentavos, 3990);
  const v3 = lerCodigo(`http://nfce.sefaz.xx.gov.br/consulta?p=${CHAVE_NFCE}|3|1|05|1234.5|1|12345678909|assin`);
  assert.equal(v3.valorCentavos, 123450);
  // código de barras do DANFE: a chave pura
  assert.equal(lerCodigo(CHAVE_NFE).chave?.chave, CHAVE_NFE);
  assert.equal(lerCodigo("qualquer coisa").chave, null);
});

test("valor em reais", () => {
  assert.equal(centavosDeReais("1.234,56"), 123456);
  assert.equal(centavosDeReais("39,90"), 3990);
  assert.equal(centavosDeReais("1234,5"), null);
  assert.equal(reaisParaCampo(123456), "1.234,56");
});

test("valor total da nota: na mesma linha, embaixo do rótulo e no cupom da NFC-e", () => {
  assert.equal(acharValorTotal("VALOR TOTAL DA NOTA 1.904,50"), 190450);
  assert.equal(
    acharValorTotal("BASE DE CÁLC. DO ICMS VALOR DO ICMS VALOR TOTAL DOS PRODUTOS VALOR TOTAL DA NOTA\n0,00 0,00 190,00 194,50"),
    19450,
  );
  assert.equal(acharValorTotal("Qtd. total de itens 2\nValor a pagar R$ 39,90\nFORMA PAGAMENTO"), 3990);
  assert.equal(acharValorTotal("sem total aqui 10,00"), null);
});

test("linhas de produto: NCM seguido de CST e CFOP; ignora CEP e telefone", () => {
  const texto = [
    "CEP 01310100 FONE 11999990000",
    "CAM01 CAMISETA DE ALGODAO 61091000 000 5102 UN 2,0000 50,00 100,00 100,00 18,00 0,00 18,00",
    "ARZ5 ARROZ PARBOILIZADO 5 KG 1006.30.11 0102 5102 PCT 3,0000 30,00 90,00 0,00 0,00",
    "linha qualquer 12345678 sem cfop",
  ].join("\n");
  const itens = acharItens(texto);
  assert.equal(itens.length, 2);
  assert.deepEqual(
    itens.map((i) => [i.ncm, i.valorCentavos]),
    [
      ["61091000", 10000],
      ["10063011", 9000],
    ],
  );
  // linha cortada (sem os 3 números): acha o NCM, mas não inventa valor
  assert.equal(acharItens("PROD 61091000 000 5102 UN 2,0000")[0]?.valorCentavos, null);
});

test("junta tudo: o QR code manda no valor; sem QR, vale o texto", () => {
  const texto = `CHAVE DE ACESSO ${CHAVE_NFE}\nVALOR TOTAL DA NOTA 194,50\nCAM01 CAMISETA 61091000 000 5102 UN 2,0000 50,00 100,00`;
  const r = interpretarNota(texto);
  assert.equal(r.chave?.numero, "4567");
  assert.equal(r.valorTotalCentavos, 19450);
  assert.equal(r.origemValor, "texto");
  assert.equal(r.itens[0].ncm, "61091000");
  const comQr = interpretarNota("Valor a pagar R$ 38,90", [`https://x.gov.br/q?p=${CHAVE_NFCE}|2|1|15|39.90|a|1|b`]);
  assert.equal(comQr.valorTotalCentavos, 3990);
  assert.equal(comQr.origemValor, "qrcode");
  assert.equal(comQr.chave?.modelo, "NFC-e");
  const vazio = interpretarNota("foto borrada");
  assert.deepEqual(vazio, { chave: null, valorTotalCentavos: null, origemValor: null, vezesValor: 0, itens: [] });
});

test("linhas de produto como o OCR lê de verdade: bordas da tabela e letras no lugar de números", () => {
  // texto tirado pelo Tesseract de uma foto inclinada de um DANFE fictício (docs/tickets/T60)
  const texto = [
    "CAMOL ICAMISETADE ALGODAO — |61091000 ooo [5102   tun [2,0000 [50,00 [100,00 f100,00 [18,00 |",
    "aRZ5 — ARROZ PARBOILIZADO 5 KG 10063011 [000 [5102  IPcTI2,0000 [30,00 jao.oo —jan.co | 16,20",
    "CAMO1 |CAMISETADEALGODAO — |61091000[/000 [5102 JUN |2,0000 [50,00 [100,00 [100,00 [18,00",
  ].join("\n");
  const itens = acharItens(texto);
  assert.deepEqual(
    itens.map((i) => [i.ncm, i.valorCentavos]),
    [
      ["61091000", 10000],
      // quantidade lida errado (2 em vez de 3) e total ilegível: a conta não fecha, valor em branco
      ["10063011", null],
      ["61091000", 10000],
    ],
  );
});

test("valor do item só quando quantidade × unitário fecha", () => {
  assert.equal(acharItens("X 61091000 000 5102 UN 2,0000 50,00 90,00")[0].valorCentavos, null);
  assert.equal(acharItens("X 22030000 000 5405 UN 3,0000 3,3333 10,00")[0].valorCentavos, 1000);
  assert.equal(acharItens("X 22030000 000 5405 KG 0,5000 39,90 19,95")[0].valorCentavos, 1995);
});

test("chave: só vale com 44 números em grupos inteiros (ou 45 com um sinal grudado na ponta)", () => {
  const blocos = CHAVE_NFE.match(/.{4}/g)!;
  // número a mais NO MEIO (OCR leu "66831" no lugar de "6831"): recusa, não escorrega a janela
  const meio = [...blocos.slice(0, 5), "1" + blocos[5], ...blocos.slice(6)].join(" ");
  assert.deepEqual(acharChaves(meio), []);
  // sinal grudado na ponta ("6" antes do primeiro bloco): aceita a chave certa
  assert.equal(acharChaves(`6${blocos.join(" ")}`)[0]?.chave, CHAVE_NFE);
});

test("NFC-e: não procura NCM (o cupom não imprime); pedaço da chave não vira produto", () => {
  const texto = "DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRONICA\n5224 0617 3502.2500 0332 6530 TOTAL\nVALOR A PAGAR R$ 21,96";
  const r = interpretarNota(texto);
  assert.deepEqual(r.itens, []);
  assert.equal(r.valorTotalCentavos, 2196);
});

test("valor total: rótulos do cupom e linha de pagamento não confundem", () => {
  assert.equal(acharValorTotal("VALOR TOTAL (R$)                  66,62 EE"), 6662);
  assert.equal(acharValorTotal("TOTAL R$                                70,00"), 7000);
  // rótulo sem valor legível na linha: NÃO pega o valor pago em dinheiro da linha de baixo
  assert.equal(acharValorTotal("VALOR A PAGAR R$          e   ,\nDinheiro 500,09\nTROCO R$ 28,00"), null);
  // NFC-e com desconto: "a pagar" vem antes de "valor total"
  assert.equal(acharValorTotal("VALOR TOTAL R$ 50,00\nDESCONTO R$ 5,00\nVALOR A PAGAR R$ 45,00"), 4500);
});

test("leiaute novo do DANFE (reforma): NCM dentro da descrição, valor na linha de cima", () => {
  const texto = [
    "TIJOLO CERAMICO 6 FUROS CST 000 1.000,00 1,20 1.200,00 ICMS 1.200,00 ICMS 17,00% CBS 0,90%",
    "Lote 2026-11 CFOP 5101 [UN] IBS / CBS 1.200,00 IBS UF 0,10% IPI 5,00%",
    "[CÓD TIJ-001] [NCM 69041000] IPI 1.200,00 IBS MUN 0,00%",
    "ARGAMASSA COLANTE AC-II 20KG CST 000 50,00 28,50 1.425,00 ICMS 1.425,00",
    "[CÓD ARG-020] [NCM 32149000] CFOP 5102 [SC] IBS / CBS 1.425,00",
  ].join("\n");
  assert.deepEqual(
    acharItens(texto).map((i) => [i.ncm, i.valorCentavos]),
    [
      ["69041000", 120000],
      ["32149000", 142500],
    ],
  );
});

test("valor: lido em dois rótulos ou confirmado pela forma de pagamento conta como 2 vezes", () => {
  assert.deepEqual(lerValorTotal("VALOR TOTAL R$ 34,96\nVALOR A PAGAR R$ 34,96"), { centavos: 3496, vezes: 2 });
  assert.deepEqual(lerValorTotal("VALOR TOTAL (R$) 34,49\nCARTAO POS 34,49"), { centavos: 3449, vezes: 2 });
  // forma de pagamento sozinha não vira valor
  assert.equal(lerValorTotal("Cartao Debito 129,67"), null);
  // dois rótulos discordam: fica o que se repete
  assert.deepEqual(lerValorTotal("VALOR TOTAL R$ 556,18\nVALOR A PAGAR R$ 556,78\nTEF 556,78"), { centavos: 55678, vezes: 2 });
});
