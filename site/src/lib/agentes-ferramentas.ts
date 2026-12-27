/**
 * Catálogo das ferramentas públicas (T65): nome, descrição para a IA, formato da entrada
 * (JSON Schema) e a função que responde. O servidor MCP e o documento OpenAPI leem daqui,
 * para os dois nunca descreverem coisas diferentes.
 *
 * Descrições em português, escritas para o modelo de IA entender QUANDO usar cada ferramenta.
 */
import {
  buscarClassificacaoFiscal,
  compararCenarios,
  consultarAliquotas,
  consultarLegislacao,
  MAX_CENARIOS,
  simularTributos,
  UFS,
} from "./agentes.ts";

type Esquema = Record<string, unknown>;

export type Ferramenta = {
  nome: string;
  titulo: string;
  descricao: string;
  esquema: Esquema;
  executar: (entrada: unknown) => unknown | Promise<unknown>;
};

const campoData: Esquema = {
  type: "string",
  pattern: "^\\d{4}-\\d{2}-\\d{2}$",
  description: "Data da venda (AAAA-MM-DD). Opcional: sem ela usamos hoje. Datas antes de 01/03/2027 (início da cobrança, adiado pelo STF) viram 01/03/2027.",
};

/** Campos de uma simulação (usados também em cada cenário da comparação). */
export const CAMPOS_SIMULACAO: Record<string, Esquema> = {
  valor: { type: "number", exclusiveMinimum: 0, maximum: 1_000_000_000, description: "Valor da venda em reais (ex.: 1000 ou 1499.90)." },
  uf: { type: "string", enum: UFS, description: "Sigla do estado onde a venda acontece (ex.: SP)." },
  cidade: { type: "string", maxLength: 80, description: "Nome da cidade (ex.: \"São Paulo\"). Acento e maiúscula não importam. Use cidade OU municipio." },
  municipio: { type: "integer", minimum: 1_000_000, maximum: 9_999_999, description: "Código IBGE do município com 7 números (ex.: 3550308). Alternativa à cidade." },
  atividade: {
    type: "string",
    maxLength: 80,
    description: "O que é vendido, em palavras simples (ex.: \"pizzaria\", \"salão de beleza\", \"dentista\") ou o id de uma atividade devolvida por buscar_classificacao_fiscal. Use atividade OU codigo.",
  },
  codigo: { type: "string", pattern: "^[0-9.\\s-]{8,12}$", description: "Código oficial: NCM (8 números, produto) ou NBS (9 números, serviço). Alternativa à atividade." },
  cClassTrib: {
    type: "string",
    pattern: "^\\d{6}$",
    description: "Classificação tributária (6 números). Opcional: com atividade, vem do dicionário; com codigo, o padrão é 000001 (tributação integral, sem redução).",
  },
  data: campoData,
  seletivo: {
    type: "string",
    enum: ["revenda", "fabricacao"],
    description:
      "Só para produto com Imposto Seletivo (bebidas, cigarros, veículos, bens minerais...). \"revenda\": quem vende comprou pronto; a CBS e o IBS são calculados e o IS não incide de novo. \"fabricacao\": fabricação, extração ou importação; ainda não calculado, porque a Receita não pôs as alíquotas do IS na calculadora oficial.",
  },
};

export const FERRAMENTAS: Ferramenta[] = [
  {
    nome: "simular_tributos",
    titulo: "Simular CBS e IBS de uma venda",
    descricao:
      "Calcula a CBS e o IBS (reforma tributária, a partir de 2027) de UMA venda, com a calculadora oficial da Receita Federal. " +
      "Precisa do valor, da UF, da cidade e do que é vendido (atividade em palavras ou código NCM/NBS). " +
      "Devolve os valores, alíquotas, redução e artigo da lei, memória de cálculo oficial, premissas assumidas e versões. " +
      "Não faça a conta por conta própria: mostre ao usuário os números desta ferramenta, as premissas e o aviso de alíquota provisória, se houver. " +
      "Se faltar a cidade, pergunte ao usuário.",
    esquema: { type: "object", properties: CAMPOS_SIMULACAO, required: ["valor", "uf"], additionalProperties: false },
    executar: simularTributos,
  },
  {
    nome: "comparar_cenarios",
    titulo: "Comparar cenários de CBS e IBS",
    descricao:
      `Simula de 2 a ${MAX_CENARIOS} cenários (por exemplo, duas atividades, duas classificações, dois valores ou duas cidades) e mostra a diferença de cada um em relação ao primeiro, em centavos. ` +
      "Cada cenário é calculado separadamente pela calculadora oficial; a diferença é só a subtração. Cenário não calculado não tem diferença.",
    esquema: {
      type: "object",
      properties: {
        cenarios: {
          type: "array",
          minItems: 2,
          maxItems: MAX_CENARIOS,
          description: "Lista de cenários. O primeiro é a base da comparação.",
          items: {
            type: "object",
            properties: { nome: { type: "string", maxLength: 80, description: "Nome curto do cenário (ex.: \"Hoje\", \"Com redução\")." }, ...CAMPOS_SIMULACAO },
            required: ["valor", "uf"],
            additionalProperties: false,
          },
        },
      },
      required: ["cenarios"],
      additionalProperties: false,
    },
    executar: compararCenarios,
  },
  {
    nome: "consultar_aliquotas",
    titulo: "Consultar alíquotas da CBS e do IBS",
    descricao:
      "Mostra as alíquotas cheias da CBS e do IBS (estadual e municipal) vigentes numa data, com o status (oficial ou provisória), a explicação e as fontes. " +
      "Reduções por setor dependem da classificação: use consultar_legislacao. Para o imposto de uma venda, use simular_tributos.",
    esquema: { type: "object", properties: { data: campoData }, additionalProperties: false },
    executar: consultarAliquotas,
  },
  {
    nome: "buscar_classificacao_fiscal",
    titulo: "Buscar NCM, NBS e cClassTrib",
    descricao:
      "Procura o que é vendido nas tabelas oficiais (NCM para produtos, NBS para serviços, cClassTrib para a classificação tributária) e no dicionário de atividades do Calcula Reforma. " +
      "Aceita palavras (\"pão de queijo\", \"consulta médica\") ou um código. Use antes de simular quando não souber o código. " +
      "A escolha final da classificação é de quem emite a nota: na dúvida, mostre as opções ao usuário.",
    esquema: {
      type: "object",
      properties: { consulta: { type: "string", minLength: 2, maxLength: 120, description: "Descrição do produto ou serviço, ou um código NCM/NBS." } },
      required: ["consulta"],
      additionalProperties: false,
    },
    executar: buscarClassificacaoFiscal,
  },
  {
    nome: "consultar_legislacao",
    titulo: "Consultar a base legal de uma classificação",
    descricao:
      "Mostra o que as tabelas oficiais da calculadora dizem sobre uma classificação tributária (cClassTrib): artigo da LC 214/2025, percentual de redução da CBS e do IBS, situação tributária (CST) e modelo da memória de cálculo. " +
      "Também busca por texto em classificações, no glossário e nos artigos do Calcula Reforma. Não é parecer jurídico.",
    esquema: {
      type: "object",
      properties: {
        cClassTrib: { type: "string", pattern: "^\\d{6}$", description: "Classificação tributária com 6 números (ex.: 200047)." },
        consulta: { type: "string", minLength: 2, maxLength: 120, description: "Texto para buscar (ex.: \"restaurante\", \"split payment\"). Use quando não tiver o cClassTrib." },
        data: campoData,
      },
      additionalProperties: false,
    },
    executar: consultarLegislacao,
  },
];

export function ferramentaPorNome(nome: string): Ferramenta | undefined {
  return FERRAMENTAS.find((f) => f.nome === nome);
}
