/**
 * Notas FICTÍCIAS da demonstração pública (T50, página /demonstracao).
 *
 * Empresa, CNPJ, chaves e clientes são inventados. Os XMLs são montados aqui a partir
 * de poucos dados para ficar fácil revisar o que entra; depois passam pelo MESMO caminho
 * da importação de verdade: leitura (nfe.ts), preparo (preparo.ts) e cálculo (lote.ts).
 *
 * O mês tem, de propósito, o que aparece num mês real:
 * - notas de venda NF-e e NFC-e com produtos de cesta básica (redução de 100%),
 *   hortifrúti, higiene (redução de 60%) e tributação integral;
 * - uma nota CANCELADA (sai da soma, com o motivo);
 * - um arquivo REPETIDO (entra uma vez só);
 * - um item sem NCM (não é calculado e aparece com o motivo, nunca com número inventado).
 */

export const EMPRESA_DEMONSTRACAO = {
  nome: "Mercadinho Exemplo (empresa fictícia)",
  cnpj: "00000000000191",
  municipio: "3550308", // São Paulo (SP)
};

type ItemExemplo = {
  descricao: string;
  ncm: string;
  cfop?: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  /** cClassTrib que viria na nota (vazio = a nota não informa) */
  cClassTrib: string;
};

type NotaExemplo = {
  arquivo: string;
  modelo: "55" | "65";
  numero: number;
  dia: string; // 2027-01-DD
  /** 100 = autorizada, 101 = cancelada (tabela de status da SEFAZ) */
  status: 100 | 101;
  itens: ItemExemplo[];
};

const ARROZ = { descricao: "Arroz branco tipo 1, 5 kg", ncm: "10063021", unidade: "PCT", cClassTrib: "200003" };
const LEITE = { descricao: "Leite UHT integral 1 L", ncm: "04011010", unidade: "UN", cClassTrib: "200003" };
const BANANA = { descricao: "Banana nanica (kg)", ncm: "08039000", unidade: "KG", cClassTrib: "200014" };
const OVOS = { descricao: "Ovos brancos, dúzia", ncm: "04072100", unidade: "DZ", cClassTrib: "200014" };
const SABONETE = { descricao: "Sabonete em barra 90 g", ncm: "34011190", unidade: "UN", cClassTrib: "200035" };
const BISCOITO = { descricao: "Biscoito recheado 130 g", ncm: "19053100", unidade: "UN", cClassTrib: "000001" };
const AGUA = { descricao: "Água mineral sem gás 1,5 L", ncm: "22011000", unidade: "UN", cClassTrib: "000001" };

const NOTAS: NotaExemplo[] = [
  {
    arquivo: "nfe-1001.xml",
    modelo: "55",
    numero: 1001,
    dia: "2027-01-04",
    status: 100,
    itens: [
      { ...ARROZ, quantidade: 20, valorUnitario: 27.9 },
      { ...LEITE, quantidade: 48, valorUnitario: 5.49 },
      { ...SABONETE, quantidade: 24, valorUnitario: 2.99 },
    ],
  },
  {
    arquivo: "nfce-501.xml",
    modelo: "65",
    numero: 501,
    dia: "2027-01-08",
    status: 100,
    itens: [
      { ...BANANA, quantidade: 3.5, valorUnitario: 6.98 },
      { ...OVOS, quantidade: 2, valorUnitario: 11.9 },
      { ...BISCOITO, quantidade: 3, valorUnitario: 9.99 },
    ],
  },
  {
    arquivo: "nfce-502.xml",
    modelo: "65",
    numero: 502,
    dia: "2027-01-15",
    status: 100,
    itens: [
      { ...AGUA, quantidade: 6, valorUnitario: 2.79 },
      { ...ARROZ, quantidade: 2, valorUnitario: 27.9 },
      { ...BISCOITO, quantidade: 2, valorUnitario: 9.99 },
    ],
  },
  {
    arquivo: "nfe-1002.xml",
    modelo: "55",
    numero: 1002,
    dia: "2027-01-20",
    status: 100,
    itens: [
      { ...LEITE, quantidade: 96, valorUnitario: 5.39 },
      { ...OVOS, quantidade: 30, valorUnitario: 11.5 },
      { ...AGUA, quantidade: 24, valorUnitario: 2.69 },
    ],
  },
  {
    arquivo: "nfce-503.xml",
    modelo: "65",
    numero: 503,
    dia: "2027-01-22",
    status: 101, // cancelada: sai da soma
    itens: [{ ...BISCOITO, quantidade: 10, valorUnitario: 9.99 }],
  },
  {
    arquivo: "nfce-504.xml",
    modelo: "65",
    numero: 504,
    dia: "2027-01-28",
    status: 100,
    itens: [
      { ...SABONETE, quantidade: 4, valorUnitario: 2.99 },
      { ...BANANA, quantidade: 2, valorUnitario: 6.98 },
      // A nota não informa o NCM: o item não é calculado e aparece com o motivo.
      { descricao: "Sacola retornável", ncm: "", unidade: "UN", quantidade: 1, valorUnitario: 4.5, cClassTrib: "000001" },
    ],
  },
];

const dinheiro = (v: number) => v.toFixed(2);

/** Chave de 44 números (fictícia): UF + AAMM + CNPJ + modelo + série + número + tipo + código + dígito. */
function chave(n: NotaExemplo): string {
  const num = String(n.numero).padStart(9, "0");
  return `352701${EMPRESA_DEMONSTRACAO.cnpj}${n.modelo}001${num}1${num.slice(1)}0`;
}

function xml(n: NotaExemplo): string {
  const itens = n.itens
    .map((i, k) => {
      const total = Math.round(i.quantidade * i.valorUnitario * 100) / 100;
      return `<det nItem="${k + 1}"><prod><cProd>P${k + 1}</cProd><xProd>${i.descricao}</xProd>${i.ncm ? `<NCM>${i.ncm}</NCM>` : ""}<CFOP>${i.cfop ?? "5102"}</CFOP><uCom>${i.unidade}</uCom><qCom>${i.quantidade.toFixed(4)}</qCom><vUnCom>${dinheiro(i.valorUnitario)}</vUnCom><vProd>${dinheiro(total)}</vProd><indTot>1</indTot></prod><imposto><IBSCBS><CST>${i.cClassTrib.slice(0, 3)}</CST><cClassTrib>${i.cClassTrib}</cClassTrib><gIBSCBS><vBC>${dinheiro(total)}</vBC></gIBSCBS></IBSCBS></imposto></det>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Nota FICTÍCIA da demonstração: empresa, CNPJ e chave inventados. -->
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave(n)}" versao="4.00"><ide><cUF>35</cUF><natOp>Venda de mercadoria</natOp><mod>${n.modelo}</mod><serie>1</serie><nNF>${n.numero}</nNF><dhEmi>${n.dia}T10:00:00-03:00</dhEmi><tpNF>1</tpNF><cMunFG>${EMPRESA_DEMONSTRACAO.municipio}</cMunFG><finNFe>1</finNFe></ide><emit><CNPJ>${EMPRESA_DEMONSTRACAO.cnpj}</CNPJ><xNome>${EMPRESA_DEMONSTRACAO.nome}</xNome></emit>${itens}</infNFe></NFe><protNFe versao="4.00"><infProt><cStat>${n.status}</cStat></infProt></protNFe></nfeProc>`;
}

/** Os arquivos da demonstração, como se a pessoa tivesse escolhido todos de uma vez. */
export function arquivosDaDemonstracao(): { nome: string; texto: string }[] {
  const arquivos = NOTAS.map((n) => ({ nome: n.arquivo, texto: xml(n) }));
  // O mesmo arquivo enviado duas vezes (acontece muito ao juntar pastas): entra uma vez só.
  arquivos.push({ nome: "copia-nfe-1001.xml", texto: arquivos[0].texto });
  return arquivos;
}
