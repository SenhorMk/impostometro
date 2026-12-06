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
 * - Locação (LC 214, art. 251, § 2º): no ano anterior, mais de 3 imóveis E receita acima de R$ 240 mil;
 *   no próprio ano, receita acima de R$ 288 mil (o limite mais 20%), com qualquer número de imóveis.
 *   Limites corrigidos mês a mês pelo IPCA (§ 5º). Revisão do Mateus no PR #63 (06/12/2026).
 * - Venda de imóveis (LC 214, art. 251, § 2º): mais de 3 imóveis comprados há menos de 5 anos, ou mais
 *   de 1 construído pela própria pessoa, vendidos no ano anterior OU no próprio ano.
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
  /**
   * Os limites de aluguel e de produtor rural estão em valor da lei e são corrigidos mês a mês pelo IPCA
   * (art. 251, § 5º, no aluguel). O valor corrigido é sempre maior que o da lei, então quem fica até 10%
   * acima do valor da lei pode estar abaixo do limite atualizado: o teste não conclui nessa faixa.
   * Suposição: margem de 10% (folga para a correção acumulada até 2027); trocar pelo valor atualizado
   * quando a Receita publicar.
   */
  margemIpca: 0.1,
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
  /** Venda: quantos imóveis comprados há menos de 5 anos vendeu neste ano (a lei também olha o próprio ano). */
  imoveisAnoCorrente?: number;
  /** Venda: quantos construídos pela própria pessoa vendeu neste ano. */
  imoveisConstruidosAnoCorrente?: number;
  /** Optou (ou quer optar) pelo regime regular de CBS e IBS mesmo abaixo do limite. */
  optouRegimeRegular?: boolean;
};

export type Situacao = "entra" | "nao-entra" | "perto-do-limite" | "ja-tem-cnpj" | "falta-resposta";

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

type Faixa = "abaixo" | "perto" | "acima";

/** Compara com um limite corrigido pelo IPCA. "perto": acima do valor da lei, mas dentro da margem. */
function comparar(valor: number, limiteDaLei: number, inclusivo = false): Faixa {
  const passou = inclusivo ? valor >= limiteDaLei : valor > limiteDaLei;
  if (!passou) return "abaixo";
  return valor > limiteDaLei * (1 + LIMITES.margemIpca) ? "acima" : "perto";
}

function pertoDoLimite(valor: number, limiteDaLei: number, base: string[]): Resposta {
  return {
    situacao: "perto-do-limite",
    titulo: "Você está perto do limite: não dá para concluir sem o valor atualizado",
    explicacao: [
      `Você informou ${real(valor)}. O limite da lei é ${real(limiteDaLei)}, mas ele é corrigido mês a mês pelo IPCA, então o valor que vale em 2027 é maior.`,
      `Com até ${Math.round(LIMITES.margemIpca * 100)}% acima do valor da lei, você pode estar abaixo do limite corrigido. Preferimos não chutar.`,
    ],
    base,
    passos: [
      "Peça a um contador o limite atualizado do mês em que você está.",
      "Se você passar do limite atualizado, a inscrição no CNPJ é grátis pelo Portal de Serviços da Receita Federal, com conta gov.br prata ou ouro.",
    ],
  };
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
      if (!valido(r.imoveis)) return falta("quantos imóveis você alugou no ano passado");
      if (!valido(r.receitaAno)) return falta("quanto recebeu de aluguel no ano passado");
      if (!valido(r.receitaAnoCorrente)) return falta("quanto já recebeu de aluguel neste ano (pode ser 0)");
      const muitosImoveis = r.imoveis > LIMITES.imoveis;
      // Dois gatilhos separados (art. 251, § 2º): ano anterior pede mais de 3 imóveis E receita acima
      // de R$ 240 mil; no próprio ano basta a receita passar do limite acrescido de 20% (R$ 288 mil).
      const anterior = muitosImoveis ? comparar(r.receitaAno, LIMITES.locacaoAnoAnterior) : "abaixo";
      const corrente = comparar(r.receitaAnoCorrente, LIMITES.locacaoAnoCorrente);
      const base = [
        "LC 214/2025, art. 251, § 2º (locação por pessoa física: ano anterior com mais de 3 imóveis e receita acima do limite; no próprio ano, receita acima do limite mais 20%)",
        "LC 214/2025, art. 251, § 5º (limites corrigidos mês a mês pelo IPCA)",
        "Decreto nº 13.075/2026 e Resolução CGIBS nº 13/2026 (CNPJ e documento fiscal a partir de 01/01/2027)",
      ];
      if (anterior === "acima" || corrente === "acima") {
        return {
          situacao: "entra",
          titulo: "Pelas suas respostas, você precisa de CNPJ e de emitir nota dos aluguéis",
          explicacao: [
            anterior === "acima"
              ? `Você alugou ${r.imoveis} imóveis e recebeu ${real(r.receitaAno)} no ano passado: mais de ${LIMITES.imoveis} imóveis e bem acima de ${real(LIMITES.locacaoAnoAnterior)}, as duas condições da lei. Vale a partir de 01/01/2027.`
              : `Neste ano você já recebeu ${real(r.receitaAnoCorrente)}, bem acima de ${real(LIMITES.locacaoAnoCorrente)} (o limite mais 20%). Nesse caso a lei faz você entrar ainda no mesmo ano, seja qual for o número de imóveis.`,
            "Aluguel tem redução de 70% na alíquota. No aluguel residencial há também um redutor social de R$ 600 por imóvel por mês. Este site aplica a redução de 70%, mas ainda não desconta o redutor social.",
            NAO_VIRA_EMPRESA,
          ],
          base,
          passos: PASSOS_ENTRA,
        };
      }
      if (anterior === "perto" || corrente === "perto") {
        return pertoDoLimite(
          anterior === "perto" ? r.receitaAno : r.receitaAnoCorrente,
          anterior === "perto" ? LIMITES.locacaoAnoAnterior : LIMITES.locacaoAnoCorrente,
          base,
        );
      }
      return {
        situacao: "nao-entra",
        titulo: "Pelas suas respostas, você não precisa de CNPJ pelos aluguéis em 2027",
        explicacao: [
          `A lei faz entrar quem, no ano anterior, alugou mais de ${LIMITES.imoveis} imóveis e recebeu mais de ${real(LIMITES.locacaoAnoAnterior)}, ou quem, no próprio ano, recebe mais de ${real(LIMITES.locacaoAnoCorrente)}, com qualquer número de imóveis.`,
          muitosImoveis
            ? "Você alugou mais de 3 imóveis, mas a receita do ano passado fica abaixo do limite, e a deste ano também."
            : `Você alugou ${r.imoveis} ${r.imoveis === 1 ? "imóvel" : "imóveis"} no ano passado, e a receita deste ano está abaixo de ${real(LIMITES.locacaoAnoCorrente)}.`,
          `Se neste ano o aluguel passar de ${real(LIMITES.locacaoAnoCorrente)}, você entra no mesmo ano: refaça o teste. Os limites sobem mês a mês com o IPCA.`,
        ],
        base,
        passos: ["O aluguel continua no Imposto de Renda da pessoa física, como hoje."],
      };
    }
    case "venda-imoveis": {
      if (!valido(r.imoveis)) return falta("quantos imóveis você vendeu no ano passado (pode ser 0)");
      if (!valido(r.imoveisAnoCorrente)) return falta("quantos imóveis você vendeu neste ano (pode ser 0)");
      const construidos = valido(r.imoveisConstruidos) ? r.imoveisConstruidos : 0;
      const construidosAno = valido(r.imoveisConstruidosAnoCorrente) ? r.imoveisConstruidosAnoCorrente : 0;
      const base = [
        "LC 214/2025, art. 251, § 2º (venda de imóveis por pessoa física, no ano anterior ou no próprio ano)",
        "Decreto nº 13.075/2026 e Resolução CGIBS nº 13/2026 (CNPJ e documento fiscal a partir de 01/01/2027)",
      ];
      const passou = (vendidos: number, feitos: number) => vendidos > LIMITES.imoveis || feitos > LIMITES.imoveisConstruidos;
      const anterior = passou(r.imoveis, construidos);
      const corrente = passou(r.imoveisAnoCorrente, construidosAno);
      if (anterior || corrente) {
        const [vendidos, feitos, quando] = anterior ? [r.imoveis, construidos, "no ano passado"] : [r.imoveisAnoCorrente, construidosAno, "neste ano"];
        return {
          situacao: "entra",
          titulo: "Pelas suas respostas, você precisa de CNPJ e de emitir nota das vendas de imóveis",
          explicacao: [
            feitos > LIMITES.imoveisConstruidos
              ? `Você vendeu ${feitos} imóveis construídos por você ${quando}: a partir de 2 já entra.`
              : `Você vendeu ${vendidos} imóveis comprados há menos de 5 anos ${quando}: a partir de 4 já entra. O valor não importa nesse caso.`,
            corrente && !anterior ? "Quando os limites são passados no próprio ano, a lei faz você entrar ainda no mesmo ano." : "Vale a partir de 01/01/2027.",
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
          "A lei vale para quem vende mais de 3 imóveis comprados há menos de 5 anos, ou mais de 1 imóvel construído pela própria pessoa, no ano anterior ou no próprio ano.",
          "Se você vender mais imóveis ainda neste ano, refaça o teste: pode entrar no mesmo ano.",
        ],
        base,
        passos: [],
      };
    }
    case "produtor-rural": {
      if (!valido(r.receitaAno)) return falta("quanto a produção rende por ano");
      const base = [
        "LC 214/2025 (produtor rural contribuinte: receita a partir de R$ 3,6 milhões por ano, corrigidos pelo IPCA, ou opção)",
        "Ato Conjunto RFB/CGIBS nº 8/2026 (produtor rural não contribuinte dispensado de CNPJ até 31/12/2028)",
      ];
      const faixa = r.receitaAno >= LIMITES.produtorRural ? comparar(r.receitaAno, LIMITES.produtorRural, true) : "abaixo";
      if (faixa === "perto" && !r.optouRegimeRegular) return pertoDoLimite(r.receitaAno, LIMITES.produtorRural, base);
      if (faixa === "acima" || r.optouRegimeRegular) {
        return {
          situacao: "entra",
          titulo: "Pelas suas respostas, você precisa de CNPJ como produtor rural",
          explicacao: [
            faixa === "acima"
              ? `Com receita bem acima de ${real(LIMITES.produtorRural)} por ano, o produtor rural é contribuinte da CBS e do IBS.`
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
