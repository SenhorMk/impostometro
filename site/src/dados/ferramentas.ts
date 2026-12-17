/**
 * T77 (17/12/2026): catálogo único das ferramentas do site.
 *
 * Antes, várias funções só apareciam dentro de um guia (o comparador 2026 x 2027 dentro do artigo,
 * o crédito do estoque dentro de outro...). Agora cada uma está aqui, uma vez, e daqui saem:
 *  - a grade "Ferramentas" da página inicial;
 *  - a página /ferramentas (todas, por grupo);
 *  - as páginas próprias /ferramentas/[slug] das ferramentas que antes só existiam num guia;
 *  - a grade da área da conta (Visão geral e /conta/ferramentas);
 *  - o menu do cabeçalho.
 * Nova ferramenta? Acrescente aqui e ela aparece em todos esses lugares.
 */

export type IdIcone =
  | "calculadora"
  | "camera"
  | "balanca"
  | "caixa"
  | "aperto"
  | "garrafa"
  | "grade"
  | "pergunta"
  | "lista"
  | "casa"
  | "livro"
  | "conversa"
  | "nuvem"
  | "painel"
  | "sino"
  | "relogio"
  | "predio"
  | "codigo"
  | "filme";

/** Ferramentas que antes só apareciam dentro de um guia (dados/conteudo.ts, campo `ferramenta`). */
export type IdEmbutida = "teste-cnpj" | "exemplo-hospedagem" | "exemplo-fornecedor" | "credito-estoque" | "comparar-2026-2027" | "checklist-regime";

export type Grupo = "calcular" | "planejar" | "conta" | "entender";

export type Ferramenta = {
  id: string;
  nome: string;
  /** Uma frase: o que a pessoa consegue fazer. */
  resumo: string;
  href: string;
  icone: IdIcone;
  grupo: Grupo;
  /** Precisa entrar na conta para usar. */
  conta?: boolean;
  /** Etiqueta "Novo" no cartão. Tirar quando deixar de ser novidade. */
  novo?: boolean;
  /** Aparece na grade curta da página inicial. */
  inicio?: boolean;
  /** Página própria em /ferramentas/[slug] para uma ferramenta que antes só existia num guia. */
  pagina?: {
    slug: string;
    embutida: IdEmbutida;
    /** Título e descrição para o Google. */
    titulo: string;
    descricao: string;
    /** Guia que explica o assunto (slug em dados/conteudo.ts). */
    guia: string;
  };
};

export const GRUPOS: { id: Grupo; nome: string; descricao: string }[] = [
  { id: "calcular", nome: "Calcular", descricao: "Contas feitas pela calculadora oficial, grátis e sem cadastro." },
  { id: "planejar", nome: "Planejar 2027", descricao: "Testes e listas para saber o que muda para você." },
  { id: "conta", nome: "Na sua conta", descricao: "Para o mês inteiro: notas, painel, pendências e histórico." },
  { id: "entender", nome: "Entender e conectar", descricao: "Palavras da reforma, exemplos prontos e uso com IA." },
];

export const FERRAMENTAS: Ferramenta[] = [
  // Calcular
  { id: "venda", nome: "Calcular uma venda", resumo: "CBS e IBS de uma venda em reais, com a conta inteira aberta.", href: "/#calculadora", icone: "calculadora", grupo: "calcular", inicio: true },
  {
    id: "comparar",
    nome: "2026 x 2027",
    resumo: "Compare o PIS e a Cofins de hoje com a CBS do ano que vem.",
    href: "/ferramentas/comparar-2026-e-2027",
    icone: "balanca",
    grupo: "calcular",
    novo: true,
    inicio: true,
    pagina: {
      slug: "comparar-2026-e-2027",
      embutida: "comparar-2026-2027",
      titulo: "Comparar 2026 x 2027: PIS e Cofins de hoje contra a CBS",
      descricao: "Informe o regime, o que a empresa vende, as vendas e as compras do mês e veja quanto muda de 2026 para 2027. A CBS sai da calculadora oficial.",
      guia: "comparar-2026-e-2027",
    },
  },
  {
    id: "estoque",
    nome: "Crédito do estoque",
    resumo: "Quanto o estoque de 31/12/2026 devolve de CBS, em 12 parcelas.",
    href: "/ferramentas/credito-do-estoque",
    icone: "caixa",
    grupo: "calcular",
    novo: true,
    inicio: true,
    pagina: {
      slug: "credito-do-estoque",
      embutida: "credito-estoque",
      titulo: "Calculadora do crédito de CBS sobre o estoque de 31/12/2026",
      descricao: "Digite o valor do estoque elegível e veja o crédito de CBS e as 12 parcelas mensais, pela regra da LC 214, art. 381.",
      guia: "credito-de-cbs-sobre-o-estoque",
    },
  },
  {
    id: "fornecedor",
    nome: "Crédito x fornecedor",
    resumo: "Por que o fornecedor certo baixa o custo da compra em 2027.",
    href: "/ferramentas/credito-do-fornecedor",
    icone: "aperto",
    grupo: "calcular",
    inicio: true,
    pagina: {
      slug: "credito-do-fornecedor",
      embutida: "exemplo-fornecedor",
      titulo: "Crédito de CBS e o fornecedor: exemplo calculado de compra e venda",
      descricao: "Uma compra e uma venda calculadas pela calculadora oficial mostram quanto de crédito a empresa desconta e por que o fornecedor faz diferença.",
      guia: "credito-depende-do-fornecedor-2027",
    },
  },
  { id: "foto", nome: "Ler a foto da nota", resumo: "Tire uma foto da nota e a simulação se preenche sozinha.", href: "/#calculadora", icone: "camera", grupo: "calcular" },
  { id: "seletivo", nome: "Imposto Seletivo", resumo: "Veja se o seu produto paga o “imposto do pecado” em 2027.", href: "/imposto-seletivo", icone: "garrafa", grupo: "calcular", inicio: true },
  { id: "setor", nome: "Imposto por setor", resumo: "A conta pronta de uma venda em mais de 50 atividades.", href: "/imposto-2027", icone: "grade", grupo: "calcular" },

  // Planejar 2027
  {
    id: "cnpj",
    nome: "Preciso de CNPJ?",
    resumo: "Teste de 1 minuto para quem trabalha por conta própria ou aluga imóvel.",
    href: "/ferramentas/preciso-de-cnpj",
    icone: "pergunta",
    grupo: "planejar",
    inicio: true,
    pagina: {
      slug: "preciso-de-cnpj",
      embutida: "teste-cnpj",
      titulo: "Teste: preciso de CNPJ em 2027?",
      descricao: "Escolha o que você faz, informe quanto fatura e veja se a reforma obriga você a ter CNPJ e emitir nota em 2027. Nada do que você responde é enviado.",
      guia: "preciso-de-cnpj-em-2027",
    },
  },
  {
    id: "checklist",
    nome: "Checklist 2027",
    resumo: "O que fazer até dezembro e no 1º semestre, conforme o seu regime.",
    href: "/ferramentas/checklist-2027",
    icone: "lista",
    grupo: "planejar",
    novo: true,
    inicio: true,
    pagina: {
      slug: "checklist-2027",
      embutida: "checklist-regime",
      titulo: "Checklist da reforma 2027 por regime: o que fazer e quando",
      descricao: "Escolha o regime da empresa e marque o que já fez: o checklist mostra o que falta até dezembro de 2026 e no 1º semestre de 2027.",
      guia: "checklist-reforma-2027-por-regime",
    },
  },
  {
    id: "temporada",
    nome: "Aluguel por temporada",
    resumo: "Quanto de CBS e IBS sai numa diária de Airbnb, calculado.",
    href: "/ferramentas/aluguel-por-temporada",
    icone: "casa",
    grupo: "planejar",
    pagina: {
      slug: "aluguel-por-temporada",
      embutida: "exemplo-hospedagem",
      titulo: "Aluguel por temporada em 2027: exemplo de CBS e IBS calculado",
      descricao: "Uma hospedagem calculada pela calculadora oficial, com a redução da lei aplicada. Veja quem paga e quanto.",
      guia: "aluguel-por-temporada-2027",
    },
  },
  { id: "demonstracao", nome: "Mês de exemplo", resumo: "Um mês de notas calculado, nota por nota, sem criar conta.", href: "/demonstracao", icone: "filme", grupo: "planejar", inicio: true },

  // Na conta
  { id: "importar", nome: "Importar notas (XML)", resumo: "Mande os XMLs do mês e veja a CBS e o IBS de cada item.", href: "/importar", icone: "nuvem", grupo: "conta", conta: true, inicio: true },
  { id: "painel", nome: "Painel do mês", resumo: "Total do mês, por produto, e o que ficou de fora.", href: "/conta/painel", icone: "painel", grupo: "conta", conta: true },
  { id: "pendencias", nome: "Pendências", resumo: "Notas para conferir e pedidos do seu assistente de IA.", href: "/conta/pendencias", icone: "sino", grupo: "conta", conta: true },
  { id: "historico", nome: "Histórico", resumo: "Todos os cálculos guardados, numa linha do tempo.", href: "/conta/historico", icone: "relogio", grupo: "conta", conta: true },
  { id: "empresas", nome: "Várias empresas", resumo: "Cadastre cada empresa (ou cada cliente, se for contador).", href: "/conta/empresa", icone: "predio", grupo: "conta", conta: true },

  // Entender e conectar
  { id: "ia", nome: "Usar no ChatGPT e no Claude", resumo: "Pergunte em conversa; a conta é da calculadora oficial.", href: "/ia", icone: "conversa", grupo: "entender" },
  { id: "glossario", nome: "Glossário", resumo: "CBS, IBS, cClassTrib e outras palavras, em português claro.", href: "/glossario", icone: "livro", grupo: "entender" },
  { id: "api", nome: "API para desenvolvedores", resumo: "Ligue o cálculo ao seu sistema ou ERP.", href: "/desenvolvedores", icone: "codigo", grupo: "entender" },
];

export const FERRAMENTAS_COM_PAGINA = FERRAMENTAS.filter((f): f is Ferramenta & { pagina: NonNullable<Ferramenta["pagina"]> } => Boolean(f.pagina));

export function ferramentaPorSlug(slug: string) {
  return FERRAMENTAS_COM_PAGINA.find((f) => f.pagina.slug === slug);
}

/** A ferramenta que mora dentro de um guia, para o guia apontar para a página própria. */
export function ferramentaDoGuia(slugGuia: string) {
  return FERRAMENTAS_COM_PAGINA.find((f) => f.pagina.guia === slugGuia);
}
