/**
 * Teste "Preciso de CNPJ em 2027?" (06/12/2026).
 *
 * Diz se uma pessoa física passa a ser contribuinte da CBS e do IBS em 2027 e, por isso, precisa
 * se inscrever no CNPJ e emitir documento fiscal eletrônico a partir de 01/01/2027.
 * Função pura: roda no navegador, não grava nem envia nada (LGPD: nenhum dado sai do aparelho).
 *
 * Regras e fontes (conferidas pelo Mateus em 06/12/2026; detalhes em docs/cnpj-pessoa-fisica.md):
 * - Obrigação de CNPJ e documento fiscal a partir de 01/01/2027: Decreto 13.075/2026 (CBS) e
 *   Resolução CGIBS 13/2026 (IBS). O CNPJ da pessoa física é só cadastro: não vira empresa (Receita).
 * - Nanoempreendedor (LC 214, art. 26): receita bruta abaixo de 50% do limite do MEI (R$ 81 mil),
 *   ou seja, abaixo de R$ 40,5 mil por ano. Motorista e entregador de aplicativo contam 25% do bruto.
 *   Não é contribuinte e está dispensado de CNPJ e de nota até 31/12/2028 (Ato Conjunto RFB/CGIBS 6/2026),
 *   salvo se optar pelo regime regular.
 * - Locação (LC 214, art. 251): no ano anterior, mais de 3 imóveis E receita acima de R$ 240 mil
 *   (corrigida pelo IPCA). No próprio ano, receita acima de R$ 288 mil com mais de 3 imóveis.
 * - Venda de imóveis (LC 214, art. 251): mais de 3 imóveis vendidos no ano anterior, comprados há menos
 *   de 5 anos, ou mais de 1 construído pela própria pessoa nos 5 anos anteriores.
 * - Produtor rural: receita a partir de R$ 3,6 milhões por ano (corrigida pelo IPCA) ou opção pelo regime
 *   regular. Quem não é contribuinte está dispensado de CNPJ até 31/12/2028 (Ato Conjunto RFB/CGIBS 8/2026).
 *
 * Os valores-limite mudam com o IPCA ou com o limite do MEI: atualize LIMITES e a data em ATUALIZADO_EM.
 */

export const ATUALIZADO_EM = "2026-12-06";

export const LIMITES = {
  /** Metade do limite anual do MEI (R$ 81 mil). Abaixo disso, nanoempreendedor. */
  nanoempreendedor: 40_500,
  /** Parte da receita bruta de motorista e entregador de aplicativo que conta para o limite. */
  fracaoAplicativo: 0.25,
  /** Locação: receita do ano anterior acima disso (com mais de 3 imóveis). */
  locacaoAnoAnterior: 240_000,
  /** Locação: receita do próprio ano acima disso (com mais de 3 imóveis). */
  locacaoAnoCorrente: 288_000,
  /** Locação e venda: mais de 3 imóveis. */
  imoveis: 3,
  /** Venda: mais de 1 imóvel construído pela própria pessoa. */
  imoveisConstruidos: 1,
  /** Produtor rural: receita a partir disso. */
  produtorRural: 3_600_000,
} as const;

export type Atividade =
  | "autonomo"
  | "aplicativo"
  | "aluguel"
  | "venda-imoveis"
  | "produtor-rural"
  | "mei"
  | "empresa"
  | "sem-atividade";

export type Respostas = {
  atividade: Atividade;
  /** Receita bruta por ano, em reais (autônomo, aplicativo, produtor rural, aluguel do ano anterior). */
  receitaAno?: number;
  /** Aluguel: receita do ano corrente até agora, em reais. */
  receitaAnoCorrente?: number;
  /** Aluguel: quantos imóveis distintos. Venda: quantos vendidos no ano anterior, comprados há menos de 5 anos. */
  imoveis?: number;
  /** Venda: quantos dos vendidos foram construídos pela própria pessoa nos 5 anos anteriores. */
  imoveisConstruidos?: number;
  /** Optou (ou quer optar) pelo regime regular de CBS e IBS mesmo abaixo do limite. */
  optouRegimeRegular?: boolean;
};

export type Situacao = "entra" | "nao-entra" | "ja-tem-cnpj" | "falta-resposta";

export type Resposta = {
  situacao: Situacao;
  titulo: string;
  explicacao: string[];
  /** Artigo ou norma em que a resposta se apoia, em texto simples. */
  base: string[];
  passos: string[];
};

const real = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

const valido = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

const PASSOS_ENTRA = [
  "Faça a inscrição no CNPJ da pessoa física: é grátis, pelo Portal de Serviços da Receita Federal, com conta gov.br prata ou ouro (aplicativo \"CNPJ Pessoa Física com Atividade Econômica\").",
  "A partir de 01/01/2027, emita nota fiscal eletrônica das suas vendas ou serviços.",
  "Simule quanto de CBS e IBS sai de cada venda na calculadora deste site.",
  "Converse com um contador: em alguns casos, abrir um MEI ou entrar no Simples pode sair mais barato, e este site não calcula esses dois regimes.",
];

const NAO_VIRA_EMPRESA =
  "O CNPJ da pessoa física é só um cadastro. Segundo a Receita Federal, ele não transforma você em empresa nem muda a sua natureza jurídica.";

function falta(campo: string): Resposta {
  return { situacao: "falta-resposta", titulo: `Falta responder: ${campo}`, explicacao: [], base: [], passos: [] };
}

function porReceita(receitaConsiderada: number, receitaInformada: number, aplicativo: boolean, optou: boolean): Resposta {
  const baseNano = [
    "LC 214/2025, art. 26 (nanoempreendedor: receita abaixo de 50% do limite do MEI)",
    "Ato Conjunto RFB/CGIBS nº 6/2026 (dispensa de CNPJ e de nota até 31/12/2028)",
  ];
  const contaApp = aplicativo
    ? `Para motorista e entregador de aplicativo conta só 25% do que você recebe: ${real(receitaInformada)} por ano viram ${real(receitaConsiderada)} na conta.`
    : null;

  if (receitaConsiderada < LIMITES.nanoempreendedor && !optou) {
    return {
      situacao: "nao-entra",
      titulo: "Pelas suas respostas, você não precisa de CNPJ em 2027",
      explicacao: [
        ...(contaApp ? [contaApp] : []),
        `Quem recebe menos de ${real(LIMITES.nanoempreendedor)} por ano é nanoempreendedor: não é contribuinte da CBS e do IBS.`,
        "O nanoempreendedor está dispensado de se inscrever no CNPJ e de emitir nota da reforma até 31/12/2028, a menos que escolha o regime regular.",
        `Se a sua receita passar de ${real(LIMITES.nanoempreendedor)} por ano, a situação muda: refaça o teste.`,
      ],
      base: baseNano,
      passos: [
        "Acompanhe quanto você recebe por ano.",
        "Se um cliente pedir nota, converse com um contador: abrir um MEI pode ser um caminho.",
      ],
    };
  }

  return {
    situacao: "entra",
    titulo: "Pelas suas respostas, você precisa de CNPJ e de emitir nota a partir de 01/01/2027",
    explicacao: [
      ...(contaApp ? [contaApp] : []),
      optou && receitaConsiderada < LIMITES.nanoempreendedor
        ? "Você ficaria abaixo do limite do nanoempreendedor, mas quem escolhe o regime regular passa a ser contribuinte da CBS e do IBS."
        : `Com ${real(receitaConsiderada)} por ano, você passa do limite do nanoempreendedor (${real(LIMITES.nanoempreendedor)}) e vira contribuinte da CBS e do IBS.`,
      NAO_VIRA_EMPRESA,
    ],
    base: [
      "LC 214/2025, art. 21 e art. 26 (contribuinte e nanoempreendedor)",
      "Decreto nº 13.075/2026 e Resolução CGIBS nº 13/2026 (CNPJ e documento fiscal a partir de 01/01/2027)",
    ],
    passos: PASSOS_ENTRA,
  };
}

/** A resposta do teste. Nunca inventa: se faltar dado, devolve "falta-resposta". */
export function precisoDeCnpj(r: Respostas): Resposta {
  switch (r.atividade) {
    case "sem-atividade":
      return {
        situacao: "nao-entra",
        titulo: "Pelas suas respostas, a regra não vale para você",
        explicacao: [
          "Quem só tem salário com carteira assinada, aposentadoria, pensão ou investimentos não vira contribuinte da CBS e do IBS por isso.",
          "Se você também vende algo ou presta serviço por conta própria, volte e escolha essa opção.",
        ],
        base: ["LC 214/2025, art. 21 (contribuinte é quem exerce atividade econômica com habitualidade ou volume)"],
        passos: [],
      };
    case "mei":
      return {
        situacao: "ja-tem-cnpj",
        titulo: "Você já tem CNPJ: como MEI, segue no Simples",
        explicacao: [
          "O MEI continua no Simples Nacional e já emite nota com o CNPJ que tem.",
          "Este site ainda não calcula o Simples Nacional. Para saber como a reforma afeta o seu MEI, fale com um contador.",
        ],
        base: ["LC 214/2025 (o Simples Nacional e o MEI continuam, com regras próprias)"],
        passos: ["Leia o guia sobre o Simples Nacional neste site."],
      };
    case "empresa":
      return {
        situacao: "ja-tem-cnpj",
        titulo: "Sua empresa já tem CNPJ",
        explicacao: [
          "Esta regra é para pessoas físicas. A empresa já é contribuinte e segue as regras do seu regime.",
          "Se a empresa está no lucro presumido ou no lucro real, você pode simular CBS e IBS das vendas neste site.",
        ],
        base: ["LC 214/2025"],
        passos: ["Simule uma venda da empresa na calculadora."],
      };
    case "autonomo":
    case "aplicativo": {
      if (!valido(r.receitaAno)) return falta("quanto você recebe por ano");
      const aplicativo = r.atividade === "aplicativo";
      const considerada = aplicativo ? r.receitaAno * LIMITES.fracaoAplicativo : r.receitaAno;
      return porReceita(considerada, r.receitaAno, aplicativo, Boolean(r.optouRegimeRegular));
    }
    case "aluguel": {
      if (!valido(r.imoveis)) return falta("quantos imóveis você aluga");
      if (!valido(r.receitaAno)) return falta("quanto recebeu de aluguel no ano passado");
      const muitosImoveis = r.imoveis > LIMITES.imoveis;
      const anoAnterior = r.receitaAno > LIMITES.locacaoAnoAnterior;
      const anoCorrente = valido(r.receitaAnoCorrente) && r.receitaAnoCorrente > LIMITES.locacaoAnoCorrente;
      const base = [
        "LC 214/2025, art. 251 (locação por pessoa física: mais de 3 imóveis e receita acima do limite)",
        "Decreto nº 13.075/2026 e Resolução CGIBS nº 13/2026 (CNPJ e documento fiscal a partir de 01/01/2027)",
      ];
      if (muitosImoveis && (anoAnterior || anoCorrente)) {
        return {
          situacao: "entra",
          titulo: "Pelas suas respostas, você precisa de CNPJ e de emitir nota dos aluguéis a partir de 01/01/2027",
          explicacao: [
            anoAnterior
              ? `Você aluga ${r.imoveis} imóveis e recebeu mais de ${real(LIMITES.locacaoAnoAnterior)} no ano passado: as duas condições da lei.`
              : `Você aluga ${r.imoveis} imóveis e neste ano já passou de ${real(LIMITES.locacaoAnoCorrente)}: a lei faz você entrar ainda neste ano.`,
            "Aluguel tem redução de 70% na alíquota. No aluguel residencial há também um redutor social de R$ 600 por imóvel por mês. Este site aplica a redução de 70%, mas ainda não desconta o redutor social.",
            NAO_VIRA_EMPRESA,
          ],
          base,
          passos: PASSOS_ENTRA,
        };
      }
      return {
        situacao: "nao-entra",
        titulo: "Pelas suas respostas, você não precisa de CNPJ pelos aluguéis em 2027",
        explicacao: [
          `A lei pede as duas condições juntas: mais de ${LIMITES.imoveis} imóveis e receita acima de ${real(LIMITES.locacaoAnoAnterior)} no ano anterior (ou acima de ${real(LIMITES.locacaoAnoCorrente)} no próprio ano).`,
          muitosImoveis
            ? "Você tem mais de 3 imóveis, mas a receita fica abaixo do limite."
            : `Você aluga ${r.imoveis} ${r.imoveis === 1 ? "imóvel" : "imóveis"}, então não entra, seja qual for o valor.`,
          "Os limites são corrigidos pelo IPCA. Se você comprar mais imóveis ou o aluguel subir, refaça o teste.",
        ],
        base,
        passos: ["O aluguel continua no Imposto de Renda da pessoa física, como hoje."],
      };
    }
    case "venda-imoveis": {
      if (!valido(r.imoveis)) return falta("quantos imóveis você vendeu no ano passado");
      const construidos = valido(r.imoveisConstruidos) ? r.imoveisConstruidos : 0;
      const base = [
        "LC 214/2025, art. 251 (venda de imóveis por pessoa física)",
        "Decreto nº 13.075/2026 e Resolução CGIBS nº 13/2026 (CNPJ e documento fiscal a partir de 01/01/2027)",
      ];
      if (r.imoveis > LIMITES.imoveis || construidos > LIMITES.imoveisConstruidos) {
        return {
          situacao: "entra",
          titulo: "Pelas suas respostas, você precisa de CNPJ e de emitir nota das vendas de imóveis",
          explicacao: [
            construidos > LIMITES.imoveisConstruidos
              ? `Você vendeu ${construidos} imóveis construídos por você nos últimos 5 anos: a partir de 2 já entra.`
              : `Você vendeu ${r.imoveis} imóveis comprados há menos de 5 anos: a partir de 4 já entra. O valor não importa nesse caso.`,
            NAO_VIRA_EMPRESA,
          ],
          base,
          passos: PASSOS_ENTRA,
        };
      }
      return {
        situacao: "nao-entra",
        titulo: "Pelas suas respostas, você não precisa de CNPJ pelas vendas de imóveis",
        explicacao: [
          "A lei vale para quem vendeu mais de 3 imóveis no ano anterior, comprados há menos de 5 anos, ou mais de 1 imóvel construído pela própria pessoa nos 5 anos anteriores.",
          "Venda do imóvel em que você mora, ou de poucos imóveis, não faz você entrar por si só.",
        ],
        base,
        passos: [],
      };
    }
    case "produtor-rural": {
      if (!valido(r.receitaAno)) return falta("quanto a produção rende por ano");
      const base = [
        "LC 214/2025 (produtor rural contribuinte: receita a partir de R$ 3,6 milhões por ano ou opção)",
        "Ato Conjunto RFB/CGIBS nº 8/2026 (produtor rural não contribuinte dispensado de CNPJ até 31/12/2028)",
      ];
      if (r.receitaAno >= LIMITES.produtorRural || r.optouRegimeRegular) {
        return {
          situacao: "entra",
          titulo: "Pelas suas respostas, você precisa de CNPJ como produtor rural",
          explicacao: [
            r.receitaAno >= LIMITES.produtorRural
              ? `Com receita a partir de ${real(LIMITES.produtorRural)} por ano, o produtor rural é contribuinte da CBS e do IBS.`
              : "Quem escolhe o regime regular passa a ser contribuinte, mesmo abaixo do limite.",
            "A inscrição do produtor rural é feita no Coletor Nacional do CNPJ.",
            NAO_VIRA_EMPRESA,
          ],
          base,
          passos: [
            "Faça a inscrição pelo Coletor Nacional do CNPJ, no Portal de Serviços da Receita Federal, com conta gov.br prata ou ouro. É grátis.",
            ...PASSOS_ENTRA.slice(1),
          ],
        };
      }
      return {
        situacao: "nao-entra",
        titulo: "Pelas suas respostas, você não precisa de CNPJ como produtor rural",
        explicacao: [
          `Abaixo de ${real(LIMITES.produtorRural)} por ano, o produtor rural não é contribuinte, a menos que escolha o regime regular.`,
          "O produtor rural que não é contribuinte está dispensado de se inscrever no CNPJ até 31/12/2028 e usa o CPF nesse período.",
        ],
        base,
        passos: ["Converse com um contador antes de escolher o regime regular: pode valer a pena por causa dos créditos de quem compra de você."],
      };
    }
  }
}
