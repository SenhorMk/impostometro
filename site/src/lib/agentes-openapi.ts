/**
 * Documento OpenAPI 3.1 da API pública (T65), servido em /api/v1/openapi.json.
 * OpenAPI é o formato padrão para descrever uma API: qualquer programador (ou ferramenta, ou
 * agente) lê esse arquivo e sabe quais endereços existem, o que mandar e o que volta.
 * Gerado a partir do mesmo catálogo do MCP (agentes-ferramentas.ts).
 */
import { AVISO_NAO_OFICIAL, URL_PUBLICA, VERSAO_API } from "./agentes.ts";
import { ferramentaPorNome } from "./agentes-ferramentas.ts";
import { LIMITES_API, LIMITES_COM_CHAVE } from "./agentes-http.ts";

type Esquema = Record<string, unknown>;

function esquemaDe(nome: string): Esquema {
  const f = ferramentaPorNome(nome);
  if (!f) throw new Error(`ferramenta ${nome} não existe`);
  return f.esquema;
}

function descricaoDe(nome: string): string {
  return ferramentaPorNome(nome)?.descricao ?? "";
}

function parametrosDeConsulta(nome: string, obrigatorios: string[] = []) {
  const props = (esquemaDe(nome).properties ?? {}) as Record<string, Esquema>;
  return Object.entries(props).map(([campo, esquema]) => ({
    name: campo,
    in: "query",
    required: obrigatorios.includes(campo),
    description: String(esquema.description ?? ""),
    schema: { ...esquema, description: undefined },
  }));
}

const respostas = (limite: number) => ({
  "200": {
    description:
      "Resposta com ok: true. Toda resposta traz o bloco transparencia (versão da calculadora oficial e das tabelas, tabela de alíquotas, fontes, data). Em simular, um item que a calculadora não calculou volta com resultado.ok: false e o motivo, sem número inventado.",
    content: { "application/json": { schema: { $ref: "#/components/schemas/Resposta" } } },
  },
  "400": {
    description: "Entrada inválida: ok: false e erro { codigo, mensagem, dica }.",
    content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } },
  },
  "413": { description: "Pedido grande demais." },
  "401": { description: "Mandou uma chave de API errada ou revogada (sem chave, a API funciona com o limite por IP).", content: { "application/json": { schema: { $ref: "#/components/schemas/Erro" } } } },
  "429": { description: `Mais de ${limite} pedidos por minuto deste IP (sem chave) ou de ${limite * 10} pela chave. Espere o tempo do cabeçalho Retry-After.` },
});

/** Chave é opcional: a lista vazia ({}) diz que dá para chamar sem nada. */
const seguranca = [{}, { chave: [] }, { portador: [] }];

export function documentoOpenApi() {
  return {
    openapi: "3.1.0",
    info: {
      title: "Calcula Reforma API",
      version: VERSAO_API,
      summary: "CBS e IBS da reforma tributária com a calculadora oficial da Receita Federal.",
      description:
        "API pública, gratuita e só de leitura. Funciona sem cadastro; com uma chave grátis (criada na conta) o limite é 10 vezes maior e o uso aparece na conta. A conta é feita pelo porte em TypeScript da calculadora oficial da Receita Federal (licença MIT), conferido contra a oficial em 1.519 pedidos. " +
        "Nenhum dado pessoal é pedido ou guardado. Os mesmos recursos estão no servidor MCP em " + URL_PUBLICA + "/api/mcp para agentes de IA.\n\n" +
        AVISO_NAO_OFICIAL,
      license: { name: "MIT (calculadora oficial e porte)", url: "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular/blob/main/LICENSE" },
      contact: { name: "Calcula Reforma by mkautobots", url: URL_PUBLICA + "/contato" },
    },
    servers: [{ url: URL_PUBLICA }],
    externalDocs: { description: "Portal para desenvolvedores: exemplos, limites, chaves e como conectar agentes", url: URL_PUBLICA + "/desenvolvedores" },
    paths: {
      "/api/v1/simular": {
        post: {
          operationId: "simular_tributos",
          summary: "Simular CBS e IBS de uma venda",
          description: descricaoDe("simular_tributos"),
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: esquemaDe("simular_tributos"),
                example: { valor: 1000, uf: "SP", cidade: "São Paulo", atividade: "pizzaria", data: "2027-01-15" },
              },
            },
          },
          responses: respostas(LIMITES_API.simular),
          security: seguranca,
        },
      },
      "/api/v1/comparar": {
        post: {
          operationId: "comparar_cenarios",
          summary: "Comparar cenários",
          description: descricaoDe("comparar_cenarios"),
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: esquemaDe("comparar_cenarios"),
                example: {
                  cenarios: [
                    { nome: "Restaurante", valor: 1000, uf: "SP", cidade: "São Paulo", atividade: "restaurante" },
                    { nome: "Salão", valor: 1000, uf: "SP", cidade: "São Paulo", atividade: "cabeleireiro" },
                  ],
                },
              },
            },
          },
          responses: respostas(LIMITES_API.comparar),
          security: seguranca,
        },
      },
      "/api/v1/aliquotas": {
        get: {
          operationId: "consultar_aliquotas",
          summary: "Alíquotas vigentes",
          description: descricaoDe("consultar_aliquotas"),
          parameters: parametrosDeConsulta("consultar_aliquotas"),
          responses: respostas(LIMITES_API.consulta),
          security: seguranca,
        },
      },
      "/api/v1/classificacao": {
        get: {
          operationId: "buscar_classificacao_fiscal",
          summary: "Buscar NCM, NBS e cClassTrib",
          description: descricaoDe("buscar_classificacao_fiscal"),
          parameters: parametrosDeConsulta("buscar_classificacao_fiscal", ["consulta"]),
          responses: respostas(LIMITES_API.consulta),
          security: seguranca,
        },
      },
      "/api/v1/legislacao": {
        get: {
          operationId: "consultar_legislacao",
          summary: "Base legal de uma classificação",
          description: descricaoDe("consultar_legislacao"),
          parameters: parametrosDeConsulta("consultar_legislacao"),
          responses: respostas(LIMITES_API.consulta),
          security: seguranca,
        },
      },
    },
    components: {
      securitySchemes: {
        chave: {
          type: "apiKey",
          in: "header",
          name: "X-Api-Key",
          description: `Opcional. Chave criada em ${URL_PUBLICA}/conta/desenvolvedor: limite por chave (${LIMITES_COM_CHAVE.simular}/min em simular, ${LIMITES_COM_CHAVE.comparar}/min em comparar, ${LIMITES_COM_CHAVE.consulta}/min nas consultas) e métricas de uso na conta.`,
        },
        portador: { type: "http", scheme: "bearer", description: "A mesma chave no cabeçalho Authorization: Bearer cr_..." },
      },
      schemas: {
        Resposta: {
          type: "object",
          required: ["ok", "transparencia"],
          properties: {
            ok: { const: true },
            transparencia: {
              type: "object",
              description: "Versões e fontes usadas nesta resposta.",
              properties: {
                calculadoraOficial: { type: "object" },
                tabelaAliquotas: { type: "object" },
                dataReferencia: { type: "string" },
                versaoApi: { type: "string" },
                avisoNaoOficial: { type: "string" },
                licenca: { type: "string" },
              },
            },
          },
          additionalProperties: true,
        },
        Erro: {
          type: "object",
          required: ["ok", "erro"],
          properties: {
            ok: { const: false },
            erro: {
              type: "object",
              required: ["codigo", "mensagem"],
              properties: { codigo: { type: "string" }, mensagem: { type: "string" }, dica: { type: "string" } },
            },
          },
        },
      },
    },
  };
}
