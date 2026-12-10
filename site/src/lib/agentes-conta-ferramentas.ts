/**
 * Catálogo das ferramentas PRIVADAS do conector com login (T67): nome, descrição para a IA e
 * formato da entrada (JSON Schema). As funções que respondem ficam em agentes-conta.ts.
 */
import { MAX_ARQUIVOS_XML, MAX_NOTAS_POR_PAGINA } from "./agentes-conta.ts";
import type { NomePrivada } from "./agentes-permissoes.ts";

type Esquema = Record<string, unknown>;

export type FerramentaPrivada = { nome: NomePrivada; titulo: string; descricao: string; esquema: Esquema; somenteLeitura: boolean };

const empresa: Esquema = {
  type: "string",
  maxLength: 80,
  description: "Empresa da conta: nome (como aparece em listar_empresas), id ou CNPJ. Sem ela, junta todas as empresas liberadas.",
};
const mes: Esquema = { type: "string", pattern: "^\\d{4}-(0[1-9]|1[0-2])$", description: "Mês das vendas (AAAA-MM), pela data de emissão das notas. Ex.: 2027-03." };
const de: Esquema = { type: "string", pattern: "^\\d{4}-\\d{2}(-\\d{2})?$", description: "Início do período (AAAA-MM-DD ou AAAA-MM). Alternativa a mes." };
const ate: Esquema = { type: "string", pattern: "^\\d{4}-\\d{2}(-\\d{2})?$", description: "Fim do período (AAAA-MM-DD ou AAAA-MM). Alternativa a mes." };

export const FERRAMENTAS_DA_CONTA: FerramentaPrivada[] = [
  {
    nome: "listar_empresas",
    titulo: "Listar as empresas da conta",
    descricao:
      "Lista as empresas cadastradas na conta do usuário no Calcula Reforma (nome, CNPJ, UF, município e regime), só as que ele liberou para assistentes. " +
      "Use primeiro quando a conta tiver mais de uma empresa, para saber o nome a passar no campo empresa das outras ferramentas.",
    esquema: { type: "object", properties: {}, additionalProperties: false },
    somenteLeitura: true,
  },
  {
    nome: "consultar_notas_fiscais",
    titulo: "Consultar as notas calculadas",
    descricao:
      "Lê as notas fiscais (NF-e, NFC-e, NFS-e) que o usuário já importou e guardou no histórico do Calcula Reforma, com a CBS e o IBS de cada nota e de cada item, como a calculadora oficial devolveu na hora. " +
      "Filtra por empresa, período (mes ou de/ate), número, chave ou busca no produto. Paginado. Valores em centavos.",
    esquema: {
      type: "object",
      properties: {
        empresa,
        mes,
        de,
        ate,
        busca: { type: "string", maxLength: 80, description: "Parte da descrição do produto ou do NCM/NBS (ex.: \"pizza\" ou \"2106\")." },
        numero: { type: "string", maxLength: 20, description: "Número da nota." },
        chave: { type: "string", maxLength: 60, description: "Chave de acesso (44 números; 50 caracteres na NFS-e)." },
        incluirItens: { type: "boolean", description: "false para trazer só os totais de cada nota (resposta menor). Padrão: true." },
        pagina: { type: "integer", minimum: 1, description: "Página (começa em 1)." },
        porPagina: { type: "integer", minimum: 1, maximum: MAX_NOTAS_POR_PAGINA, description: `Notas por página (até ${MAX_NOTAS_POR_PAGINA}). Padrão: 10.` },
      },
      additionalProperties: false,
    },
    somenteLeitura: true,
  },
  {
    nome: "apurar_periodo",
    titulo: "Somar a CBS e o IBS de um período",
    descricao:
      "Soma a CBS e o IBS das notas de venda guardadas no histórico num mês ou período, por mês, e mostra os produtos que mais pesaram. " +
      "É uma simulação do débito das vendas (créditos das compras não entram), não a apuração oficial. Valores em centavos.",
    esquema: { type: "object", properties: { empresa, mes, de, ate }, additionalProperties: false },
    somenteLeitura: true,
  },
  {
    nome: "identificar_divergencias",
    titulo: "Apontar pendências e possíveis erros",
    descricao:
      "Confere as notas guardadas de um período e aponta o que merece atenção: itens que a calculadora não calculou (e por quê), classificações sugeridas e não confirmadas, " +
      "itens sem redução cujo código tem classificação especial, cálculos feitos com alíquota antiga, notas deixadas de fora e números faltando na sequência. Só aponta; não muda nada.",
    esquema: { type: "object", properties: { empresa, mes, de, ate }, additionalProperties: false },
    somenteLeitura: true,
  },
  {
    nome: "gerar_relatorio",
    titulo: "Gerar a planilha do mês",
    descricao:
      "Monta a planilha (CSV para Excel) do mês com o resumo, os produtos e cada nota, igual à do painel do site, para o usuário mandar ao contador. " +
      "Devolve o texto do CSV e o link do site, onde também sai o PDF.",
    esquema: { type: "object", properties: { empresa, mes: { ...mes, description: "Mês do relatório (AAAA-MM). Obrigatório." } }, required: ["mes"], additionalProperties: false },
    somenteLeitura: true,
  },
  {
    nome: "importar_xml",
    titulo: "Calcular XMLs de notas enviados na conversa",
    descricao:
      `Lê e calcula até ${MAX_ARQUIVOS_XML} XMLs de NF-e, NFC-e ou NFS-e (padrão nacional) que o usuário mandou na conversa, com a calculadora oficial. ` +
      "Por padrão só calcula e NÃO guarda nada. Com guardar: true (e se o usuário liberou isso na conta), guarda o resultado no histórico da empresa: peça confirmação ao usuário antes. " +
      "Item sem cClassTrib na nota é calculado como 000001 (sem redução) e marcado como sugestão não confirmada. Valores em centavos.",
    esquema: {
      type: "object",
      properties: {
        arquivos: {
          type: "array",
          minItems: 1,
          maxItems: MAX_ARQUIVOS_XML,
          items: {
            type: "object",
            properties: {
              nome: { type: "string", maxLength: 80, description: "Nome do arquivo (ex.: nota-123.xml)." },
              xml: { type: "string", description: "Texto completo do XML da nota." },
            },
            required: ["xml"],
            additionalProperties: false,
          },
        },
        empresa: { ...empresa, description: "Empresa da conta a que as notas pertencem (obrigatória para guardar). Notas de outro CNPJ ficam de fora." },
        guardar: { type: "boolean", description: "true para guardar no histórico (só depois de o usuário confirmar). Padrão: false." },
      },
      required: ["arquivos"],
      additionalProperties: false,
    },
    somenteLeitura: false,
  },
];

export const INSTRUCOES_CONTA =
  "Conector com login do Calcula Reforma: além das ferramentas públicas (simular_tributos, comparar_cenarios, consultar_aliquotas, buscar_classificacao_fiscal, consultar_legislacao), " +
  "lê a conta do usuário: listar_empresas, consultar_notas_fiscais, apurar_periodo, identificar_divergencias, gerar_relatorio e importar_xml. " +
  "Regras: (1) não calcule impostos por conta própria; some e cite só os números das ferramentas (em centavos); " +
  "(2) diga sempre de qual empresa e período são os números e repasse avisos, premissas e o bloco transparencia; " +
  "(3) importar_xml com guardar: true só depois de o usuário confirmar, na conversa, que quer guardar; " +
  "(4) se uma ferramenta estiver desligada, explique onde o usuário liga (vem na resposta) e não insista; " +
  "(5) os dados são do usuário: não os repita para terceiros. É simulação, não apuração oficial, e não substitui o contador.";
