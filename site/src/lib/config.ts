/**
 * Configurações do site num lugar só.
 * SUPOSIÇÕES (decisões do T04, ainda do Mateus): nome, preço e limites do plano.
 */
export const SITE = {
  // "Impostômetro" já é marca conhecida da Associação Comercial de SP, então não usamos esse nome.
  // Decisão de 01/12/2026 (T46): a marca é "Calcula Reforma by mkautobots", com o selo "mk".
  // "Calcula Reforma" sozinho é descritivo e fraco como marca; a parte que distingue é a mkautobots
  // (domínio do Mateus). Detalhes e o passo da busca no INPI em docs/marca.md.
  nome: "Calcula Reforma",
  /** Dona da marca, que assina o produto ("by mkautobots"). */
  marca: "mkautobots",
  /** Nome completo, usado onde o nome aparece sozinho (rede social, Google, e-mails). */
  nomeCompleto: "Calcula Reforma by mkautobots",
  descricao:
    "Descubra em 2 minutos quanto sua empresa vai pagar de CBS e IBS em 2027. Grátis, sem cadastro e com a conta aberta, usando a calculadora oficial da Receita Federal.",
};

/** Preço em número, para os dados estruturados do Google. Manter igual a PLANOS.assinante.preco. */
export const PRECO_ASSINATURA_NUMERO = "29.00"; // SUPOSIÇÃO: preço a definir no T04

export const PLANOS = {
  gratis: {
    nome: "Grátis",
    preco: "R$ 0",
    itens: ["Simulações ilimitadas, uma venda por vez", "Conta aberta em cada resultado", "Sem cadastro"],
  },
  assinante: {
    nome: "Assinante",
    preco: "R$ 29", // SUPOSIÇÃO: preço a definir no T04
    periodo: "/mês",
    itens: [
      "Importa o XML das notas do mês de uma vez",
      "Total de CBS e IBS do mês, nota por nota",
      "Histórico para comparar meses",
      "Relatório para mandar ao contador",
    ],
  },
};

/**
 * Endereço do servidor MCP (T65/T66): o que a pessoa cola no ChatGPT ou no Claude.
 * Sempre o de produção, também nas prévias, porque é ele que fica ligado ao assistente da pessoa.
 */
export const ENDERECO_MCP = "https://calculareforma.mkautobots.site/api/mcp";

/** T67: endereço do conector COM LOGIN (lê a conta de quem autorizar). Mesmo motivo: sempre o de produção. */
export const ENDERECO_MCP_CONTA = "https://calculareforma.mkautobots.site/api/mcp/conta";
