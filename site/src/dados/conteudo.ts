/** T19: conteúdo editorial versionado. Fontes e revisão em docs/conteudo.md. */
import type { IdEmbutida } from "@/dados/ferramentas";

export const FONTES = {
  ajusteCamara: { titulo: "Agência Câmara, 09/12/2026: projeto do ajuste fiscal e Imposto Seletivo", url: "https://www.camara.leg.br/noticias/1328054-camara-aprova-projeto-do-ajuste-fiscal-que-taxa-big-techs-e-rejeita-liberacao-de-cigarros-eletronicos" },
  ajusteReuters: { titulo: "Reuters/UOL, 10/12/2026: Câmara aprova projeto de lei do ajuste fiscal", url: "https://noticias.uol.com.br/ultimas-noticias/reuters/2026/12/10/camara-aprova-projeto-de-lei-do-ajuste-fiscal-senado-adia-votacao-de-pec-para-esta-5.htm" },
  ajusteSbt: { titulo: "SBT News, 10/12/2026: Senado aprova PEC do ajuste fiscal", url: "https://sbtnews.sbt.com.br/noticia/politica/senado-aprova-pec-do-ajuste-fiscal" },
  ajusteSenado: { titulo: "Agência Senado, 10/12/2026, 01h37: relatório da PEC e compensação com CBS", url: "https://www12.senado.leg.br/noticias/materias/2026/12/10/votacao-da-pec-do-ajuste-fiscal-deve-ser-retomada-as-10h-desta-quinta-feira" },
  ajusteSancao: { titulo: "Senado Federal, 11/12/2026: PL 6.155/2026 remetido à sanção", url: "https://www25.senado.leg.br/web/atividade/materias/-/materia/176914" },
  ajusteEc143: { titulo: "Agência Senado, 11/12/2026: Congresso promulga a Emenda Constitucional 143/2026", url: "https://www12.senado.leg.br/noticias/materias/2026/12/11/congresso-promulga-emenda-do-ajuste-que-pode-poupar-r-1-trilhao-em-10-anos" },
  fenaconIs: { titulo: "Fenacon: medida provisória regulamenta o Imposto Seletivo para 2027", url: "https://fenacon.org.br/reforma-tributaria/medida-provisoria-regulamenta-o-imposto-seletivo-para-2027/" },
  lei: { titulo: "LC 214/2025, texto atualizado", url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm" },
  transicao: { titulo: "Receita Federal: entenda a reforma", url: "https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/entenda" },
  simples: { titulo: "Receita Federal: mudanças no Simples Nacional", url: "https://www8.receita.fazenda.gov.br/SimplesNacional/noticias/NoticiaCompleta.aspx?id=e595d010-1e04-4c3b-95d9-185fc58594b5" },
  nfe: { titulo: "Portal NF-e: tabelas de classificação tributária", url: "https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?AspxAutoDetectCookieSupport=1&tipoConteudo=%2FNJarYc9nus%3D" },
  informe: { titulo: "Portal NF-e: Informe Técnico 2025.002", url: "https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?AspxAutoDetectCookieSupport=1&conteudo=RkY7TWxNDgU%3D" },
  glossario: { titulo: "Receita Federal: glossário da reforma (maio de 2026)", url: "https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/reforma-tributaria-do-consumo/glossario-rtc-versao-iii-maio-de-2026.pdf/@@download/file" },
  motor: { titulo: "Receita Federal: código da calculadora de regime regular", url: "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular" },
  cnpjPf: { titulo: "Receita Federal: CNPJ da pessoa física", url: "https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-da-pessoa-fisica" },
  guiaCnpjPf: { titulo: "Receita Federal: CNPJ para pessoas físicas, guia em perguntas e respostas", url: "https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-da-pessoa-fisica/cnpj_para_pessoas_fisicas_guia_perguntas_respostas_1.0.pdf/@@download/file" },
  nanoempreendedor: { titulo: "Conselho Federal de Contabilidade: dispensa do nanoempreendedor (Ato Conjunto RFB/CGIBS nº 6/2026)", url: "https://cfc.org.br/noticias/receita-federal-e-cgibs-dispensam-nanoempreendedores-de-obrigacoes-do-ibs-e-da-cbs/" },
  splitManual: { titulo: "Receita Federal, 03/06/2026: documentação técnica da Plataforma Pública do Split Payment (Ato Conjunto RFB/CGIBS nº 2/2026)", url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/junho/receita-federal-e-cgibs-publicaram-hoje-a-documentacao-tecnica-da-plataforma-publica-do-split-payment" },
  splitTestes: { titulo: "Receita Federal, 30/09/2026: comunicado sobre os testes do split payment com as instituições de pagamento", url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/comunicado-5" },
  split2028: { titulo: "Estadão/DGABC, 30/08/2026: Receita prevê obrigatoriedade do split payment para 2028", url: "https://www.dgabc.com.br/Noticia/4344101/receita-preve-obrigatoriedade-do-split-payment-para-2028-saiba-o-que-falta" },
  simplesCgsn196: { titulo: "Receita Federal, 24/11/2026: novas regras do Simples Nacional para a transição (Resolução CGSN nº 196/2026)", url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/comite-gestor-do-simples-nacional-publica-novas-regras-para-o-simples-nacional-e-para-a-transicao-da-reforma-tributaria" },
  lc123: { titulo: "LC 123/2006 (Simples Nacional), texto atualizado: art. 23, crédito na compra de optante", url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm" },
  cib: { titulo: "Receita Federal: perguntas e respostas sobre o Cadastro Imobiliário Brasileiro (CIB)", url: "https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/perguntas-frequentes/cadastros/cib" },
  estoque381: { titulo: "Pallotta Martins, 09/11/2026: crédito de CBS sobre o estoque de 31/12 (LC 214, art. 381; Decreto 12.955/2026, arts. 605 a 613; NT EFD-Contribuições 13/2026)", url: "https://pallottamartins.com.br/2026/11/09/estoque-de-31-de-dezembro-vale-credito-de-cbs-e-a-receita-acaba-de-dizer-como-declarar/" },
  estoqueConjur: { titulo: "ConJur, 04/11/2026: crédito da CBS de mercadorias adquiridas no regime de PIS/Cofins (art. 381 e 383)", url: "https://conjur.com.br/2026-nov-04/credito-da-cbs-de-mercadorias-adquiridas-no-regime-de-pis-cofins/" },
  lc238: { titulo: "Jettax: o que muda com a LC 238/2026 (teto do MEI, empregados, perdão de dívidas)", url: "https://www.jettax.com.br/blog/novo-limite-do-mei-o-que-muda-com-a-lei-complementar-238-2026/" },
  lc238Orcamento: { titulo: "Ganhe Recompensa, 06/12/2026: a condição orçamentária do teto de R$ 110 mil (LC 238/2026, art. 3º)", url: "https://ganherecompensa.com.br/blog/limite-mei-110-mil-o-que-muda" },
  decreto13140: { titulo: "Decreto 13.140/2026: nanoempreendedor sem CNPJ e nota; DASN-Simei como documento fiscal do MEI", url: "https://horams.com.br/decreto-13140-nanoempreendedor-dispensa-cnpj-nota-mei-dasn-simei/" },
  meiNotaPf: { titulo: "Omie: nota fiscal do MEI para pessoa física em 2027 (Resolução CGSN nº 195/2026)", url: "https://www.omie.com.br/blog/fim-nota-fiscal-mei-2027/" },
  stfAdiamento: { titulo: "Rota da Jurisprudência, 22/12/2026: Toffoli homologa acordo que adia CBS, IBS e Imposto Seletivo para 01/03/2027 (ADIs 8.053 e 8.071); Dino leva ao plenário presencial", url: "https://rotadajurisprudencia.com.br/2026/12/dino-leva-ao-plenario-presencial-acordo-que-adia-cbs-ibs-e-imposto-seletivo-para-marco-decisao-de-toffoli-segue-valida/" },
  stfAdiamentoGazeta: { titulo: "Gazeta do Povo, 21/12/2026: Dino leva reforma tributária ao plenário físico; adiamento de Toffoli segue em vigor", url: "https://www.gazetadopovo.com.br/republica/dino-leva-reforma-tributaria-ao-plenario-fisico-do-supremo-adiamento-de-toffoli-segue-em-vigor/" },
  decreto13075: { titulo: "Decreto 13.075/2026: CNPJ e documento fiscal da pessoa física a partir de 01/01/2027", url: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/D13075.htm" },
  pixReceita: { titulo: "Agência Gov, 14/01/2026: Receita Federal diz que não existe tributação do Pix", url: "https://agenciagov.ebc.com.br/noticias/202601/receita-federal-orienta-a-populacao-sobre-fake-news-envolvendo-pix-e-tributacao" },
  notaDebitoJuros: { titulo: "JK Contabilidade: juros e multa cobrados de clientes e a nota de débito (LC 214, art. 12, § 1º, II)", url: "https://www.contabiljk.com.br/artigos/reforma-juros-multa-clientes" },
  pisCumulativo: { titulo: "Lei 9.718/1998 (PIS/Cofins cumulativo)", url: "https://www.planalto.gov.br/ccivil_03/leis/l9718compilada.htm" },
  pisNaoCumulativo: { titulo: "Lei 10.833/2003 (Cofins não cumulativa, 7,6%)", url: "https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm" },
} as const;

export type Fonte = keyof typeof FONTES;
/** `link`: leva a um guia ou página do site que aprofunda a seção. */
export type Secao = { titulo: string; paragrafos: string[]; fontes?: Fonte[]; link?: { href: string; rotulo: string } };
export type Artigo = {
  slug: string;
  titulo: string;
  descricao: string;
  atualizadoEm: string;
  secoes: Secao[];
  /** Ferramenta mostrada no topo do artigo (ex.: o teste "Preciso de CNPJ em 2027?"). */
  ferramenta?: IdEmbutida;
};

export const ARTIGOS: Artigo[] = [
  {
    slug: "comparar-2026-e-2027",
    titulo: "2026 x 2027: compare o PIS e a Cofins de hoje com a CBS",
    descricao: "Informe o regime, o que a empresa vende, as vendas e as compras do mês e veja quanto muda de 2026 para 2027. A CBS e o IBS saem da calculadora oficial.",
    atualizadoEm: "2026-12-17",
    ferramenta: "comparar-2026-2027",
    secoes: [
      { titulo: "O que a comparação mostra", paragrafos: [
        "Em 2027, o PIS e a Cofins acabam e a CBS entra no lugar. A simulação acima coloca os dois lado a lado para um mês: de um lado o PIS/Cofins que a empresa pagaria em 2026, do outro a CBS e o IBS de teste de 2027, já descontado o crédito das compras.",
        "A CBS e o IBS de 2027 vêm da calculadora oficial da Receita, com a alíquota de 10,4% fixada pela Resolução do Senado nº 61/2026 e as reduções de cada setor. O PIS/Cofins de 2026 é uma conta deste site pelas alíquotas gerais da lei, porque a calculadora da Receita não tem PIS nem Cofins.",
      ], fontes: ["motor", "pisCumulativo", "pisNaoCumulativo"] },
      { titulo: "Por que o serviço vendido ao consumidor sente mais", paragrafos: [
        "No lucro presumido, o PIS/Cofins era de 3,65% sem crédito. A CBS é bem maior, mas desconta o imposto das compras. Uma loja compra muito e desconta muito; um serviço tem como maior custo o salário, que não dá crédito. Por isso o mesmo faturamento pode ter resultados opostos.",
        "Quem é o cliente também pesa. Uma empresa do regime regular desconta a CBS que pagou a você; o consumidor não tem de onde descontar. Antes de mudar o preço, faça a conta com os seus números e converse com o contador.",
      ], fontes: ["lei"], link: { href: "/artigos/credito-depende-do-fornecedor-2027", rotulo: "Por que o crédito depende do fornecedor" } },
      { titulo: "O que fica de fora", paragrafos: [
        "ICMS, ISS, Imposto de Renda e INSS continuam iguais em 2027 e não entram na comparação. Produtos monofásicos, alíquota zero de PIS/Cofins, substituição tributária e o Simples Nacional também ficam de fora. O resultado é uma estimativa para conversar com o contador, não a guia do mês.",
      ] },
    ],
  },
  {
    slug: "credito-de-cbs-sobre-o-estoque",
    titulo: "Seu estoque de 31/12/2026 vira crédito de CBS: quanto e como",
    descricao: "Quem estava no PIS/Cofins cumulativo (lucro presumido) ganha 9,25% do estoque como crédito de CBS, usado em 12 parcelas. Calcule o valor e veja o que fazer até 30/06/2027.",
    atualizadoEm: "2026-12-17",
    ferramenta: "credito-estoque",
    secoes: [
      { titulo: "A regra em uma frase", paragrafos: [
        "A empresa que estava no regime cumulativo de PIS/Cofins em 31/12/2026, como a do lucro presumido, e passa a pagar CBS no regime regular em 2027 pode transformar 9,25% do estoque daquele dia em crédito de CBS (LC 214/2025, art. 381). O crédito é usado em 12 parcelas mensais, só para pagar CBS.",
      ], fontes: ["estoque381", "lei"] },
      { titulo: "O que entra e o que não entra", paragrafos: [
        "Entram bens novos para revenda, para produção ou para prestar serviço, pelo custo de compra segundo as regras do Imposto de Renda. Em produtos acabados ou em elaboração, contam só a matéria-prima e a embalagem.",
        "Ficam de fora o material de uso e consumo, o ativo imobilizado, imóveis, mercadorias de terceiros e bens comprados com alíquota zero, isenção ou suspensão de PIS/Cofins. Importados têm conta própria: o crédito é o PIS/Cofins-Importação pago, sem o adicional.",
      ], fontes: ["estoque381", "estoqueConjur"] },
      { titulo: "Prazos", paragrafos: [
        "O estoque é o da posição de 31/12/2026, com memória de cálculo por item. O crédito é informado uma única vez na EFD-Contribuições, até 30/06/2027. As 12 parcelas começam no período seguinte, e o prazo para usar é de 5 anos. Não há ressarcimento nem uso em outro tributo.",
      ], fontes: ["estoque381", "estoqueConjur"] },
      { titulo: "Lucro real e Simples", paragrafos: [
        "No lucro real, o crédito vale só para a parte do estoque que não deu crédito de PIS/Cofins, como receitas que ficavam no regime cumulativo e alguns produtos monofásicos ou com substituição tributária listados na lei.",
        "Suposição: quem continua no Simples com a CBS dentro do DAS não usa este crédito, porque a regra foi feita para quem passa ao regime regular. Se a sua empresa do Simples optou por recolher CBS e IBS por fora, confirme com o contador.",
      ], fontes: ["estoque381"] },
      { titulo: "De onde vem a conta", paragrafos: [
        "A calculadora acima faz só a conta da lei (estoque × 9,25% e a divisão em 12 parcelas). Ela não é da calculadora da Receita, que calcula a CBS de uma venda e não este crédito de transição. Quem define o valor do estoque elegível é a empresa com o contador.",
      ] },
    ],
  },
  {
    slug: "mei-em-2027",
    titulo: "MEI em 2027: novo teto, dois empregados, nota para pessoa física e a CBS",
    descricao: "O que muda para o MEI em 2027: teto de R$ 110 mil (que depende do Orçamento), até 2 empregados, perdão de dívidas do INSS, nota fiscal e por que o cliente empresa não toma crédito.",
    atualizadoEm: "2026-12-17",
    secoes: [
      { titulo: "A guia continua fixa", paragrafos: [
        "O MEI continua pagando um valor fixo por mês no DAS. A CBS e o IBS não aparecem como imposto a mais para ele em 2027. O que muda são o limite, os empregados, a nota fiscal e a relação com clientes que são empresas.",
      ], fontes: ["simples"] },
      { titulo: "Teto de R$ 110 mil em 2027 e R$ 140 mil em 2028", paragrafos: [
        "A LC 238/2026, publicada em 21/10/2026, sobe o limite do MEI de R$ 81 mil para R$ 110 mil em 2027 e R$ 140 mil em 2028. Quem abre no meio do ano tem limite proporcional: em 2027, cerca de R$ 9.166,67 por mês de atividade.",
        "A lei condiciona o aumento a que a perda de arrecadação esteja prevista no Orçamento federal. Em 17/12/2026, o Orçamento de 2027 ainda estava em votação no Congresso. Até isso se confirmar, trate o novo teto como provável, não como certo.",
      ], fontes: ["lc238", "lc238Orcamento"] },
      { titulo: "Até dois empregados", paragrafos: [
        "A partir de 01/01/2027, o MEI pode ter até dois empregados, cada um recebendo um salário mínimo ou o piso da categoria.",
      ], fontes: ["lc238"] },
      { titulo: "Perdão das dívidas do INSS", paragrafos: [
        "A mesma lei perdoa dívidas do MEI com a União vencidas até 13/10/2026, como a contribuição do INSS do DAS, com juros e multa. A parte de ICMS e ISS do DAS não é perdoada. Para manter o perdão, é preciso pagar em dia as guias que vencem nos seis meses seguintes à lei. Os meses perdoados não contam para a aposentadoria.",
      ], fontes: ["lc238"] },
      { titulo: "Nota fiscal em 2027", paragrafos: [
        "Pelo Decreto 13.140/2026 e pela Resolução CGSN nº 195/2026, a partir de 2027 o MEI pode usar a declaração anual (DASN-Simei) como documento fiscal nas vendas para pessoa física. Para cliente com CNPJ, a nota continua obrigatória. Venda sem nota continua contando no faturamento e no limite.",
      ], fontes: ["decreto13140", "meiNotaPf"] },
      { titulo: "Cliente empresa e crédito", paragrafos: [
        "Em 2027, a empresa do regime regular desconta a CBS das compras. A compra feita de um MEI não passa esse crédito. Para quem vende ao consumidor, nada muda. Para quem vende para empresas, o cliente pode passar a comparar o preço do MEI com o de um fornecedor que dá crédito. Se isso acontecer, converse com um contador sobre virar microempresa ou recolher CBS e IBS por fora no Simples.",
      ], fontes: ["lei", "lc123"], link: { href: "/artigos/credito-depende-do-fornecedor-2027", rotulo: "Em 2027, o crédito depende do fornecedor" } },
    ],
  },
  {
    slug: "pix-vai-ser-taxado-em-2027",
    titulo: "Pix vai ser taxado em 2027? Não. O que muda é para quem trabalha por conta própria",
    descricao: "Não existe imposto sobre o Pix. Em 2027, o que conta é a atividade e quanto ela fatura: entenda quem pode precisar de CNPJ e nota fiscal e faça o teste.",
    atualizadoEm: "2026-12-17",
    ferramenta: "teste-cnpj",
    secoes: [
      { titulo: "Não existe imposto sobre o Pix", paragrafos: [
        "A Receita Federal repetiu em janeiro de 2026: não existe tributação do Pix nem de movimentação financeira, e a Constituição proíbe isso. O Pix é só o caminho do dinheiro. O que interessa é o motivo do pagamento: venda, serviço, salário, presente ou reembolso.",
      ], fontes: ["pixReceita"] },
      { titulo: "Duas pessoas, o mesmo Pix, situações diferentes", paragrafos: [
        "Exemplo: duas pessoas recebem R$ 6 mil por mês pelo Pix. A primeira recebe R$ 3 mil de salário e R$ 3 mil de um trabalho por conta própria: a atividade fatura R$ 36 mil por ano. A segunda recebe os R$ 6 mil só do trabalho por conta própria: R$ 72 mil por ano. O extrato é igual, mas só a segunda pode passar do limite.",
        "Salário, aposentadoria, dinheiro de família e divisão de conta entre amigos não são faturamento de atividade. Some só o que você recebe pelo seu trabalho ou pelas suas vendas, pelo valor bruto, antes dos custos.",
      ] },
      { titulo: "Qual é o limite", paragrafos: [
        "Quem trabalha por conta própria sem ser MEI e fatura menos da metade do limite do MEI é nanoempreendedor: não é contribuinte da CBS e do IBS (LC 214, art. 26). Com o teto do MEI de R$ 81 mil, isso dá menos de R$ 40,5 mil por ano. Se o teto de R$ 110 mil valer em 2027, o limite passa a menos de R$ 55 mil; isso depende do Orçamento de 2027 (veja o guia do MEI).",
        "Motorista e entregador de aplicativo contam só 25% do que recebem. Aluguel e venda de imóveis têm regras próprias. O teste acima faz essas contas e mostra o artigo da lei.",
      ], fontes: ["lei", "lc238Orcamento"], link: { href: "/artigos/mei-em-2027", rotulo: "MEI em 2027: o novo teto" } },
      { titulo: "Acima do limite: CNPJ de pessoa física", paragrafos: [
        "Pelo Decreto 13.075/2026, a pessoa física que é contribuinte precisa de CNPJ e de documento fiscal a partir de 01/01/2027. Esse CNPJ é só um cadastro: a pessoa não vira empresa e continua declarando o Imposto de Renda como pessoa física. O cadastro é gratuito, no gov.br.",
        "O nanoempreendedor está dispensado do CNPJ e da nota da reforma. Pelo Decreto 13.140/2026, na parte federal a dispensa não tem data para acabar; no IBS, a regra a partir de 2029 depende do Comitê Gestor.",
      ], fontes: ["decreto13075", "decreto13140", "cnpjPf"] },
      { titulo: "O que fazer agora", paragrafos: [
        "Separe a conta pessoal da conta do trabalho, guarde os comprovantes do que recebe pela atividade e faça o teste. Se estiver perto ou acima do limite, converse com um contador sobre MEI ou Simples: em muitos casos o MEI sai mais barato e mais simples.",
      ] },
    ],
  },
  {
    slug: "nota-de-debito-e-nota-de-credito",
    titulo: "Nota de débito e nota de crédito: juros de atraso e descontos passam a ter CBS e IBS",
    descricao: "Em 2027, juros e multa cobrados do cliente atrasado entram na base da CBS e do IBS e pedem uma nota de débito. Desconto dado depois pede nota de crédito. Entenda com exemplos.",
    atualizadoEm: "2026-12-17",
    secoes: [
      { titulo: "Por que essas notas existem", paragrafos: [
        "Na CBS e no IBS, a conta do mês sai das notas fiscais. Se o valor de uma venda muda depois de a nota ser emitida, o ajuste também precisa de um documento fiscal. A nota de débito aumenta o imposto da operação; a nota de crédito diminui. Elas ficam ligadas à nota original.",
      ], fontes: ["nfe"] },
      { titulo: "Juros e multa do cliente atrasado", paragrafos: [
        "A lei diz que o valor da operação inclui juros, multas, acréscimos e encargos cobrados pelo fornecedor (LC 214, art. 12, § 1º, II). Então, se o cliente paga com atraso e você cobra juros e multa, esse valor a mais também tem CBS e IBS.",
        "Exemplo com números redondos: venda de R$ 1.000 e 2% de multa pelo atraso, R$ 20. A CBS e o IBS incidem também sobre esses R$ 20. A nota de débito é emitida por quem vendeu, no recebimento, pelo valor efetivamente recebido, e aponta a nota da venda.",
      ], fontes: ["lei", "notaDebitoJuros"] },
      { titulo: "Desconto dado depois da venda", paragrafos: [
        "Se você vendeu por R$ 1.000 e depois deu um desconto, o imposto destacado na nota ficou maior que o devido. A nota de crédito corrige isso e reduz o imposto. Ela também mexe no crédito do cliente, por isso precisa estar ligada à nota original.",
      ], fontes: ["nfe"] },
      { titulo: "O que fazer", paragrafos: [
        "Pergunte ao fornecedor do emissor de notas se ele já emite notas de débito e de crédito ligadas à nota original. Se você vende a prazo, combine com o contador como registrar os juros e a multa recebidos a partir de 2027.",
      ] },
    ],
  },
  {
    slug: "checklist-reforma-2027-por-regime",
    titulo: "Checklist da reforma: o que fazer até dezembro de 2026 e no 1º semestre de 2027",
    descricao: "Lista por regime (presumido, real, Simples, MEI e pessoa física) com o que fazer e quando. Marque o que já fez e salve em PDF para levar ao contador.",
    atualizadoEm: "2026-12-17",
    ferramenta: "checklist-regime",
    secoes: [
      { titulo: "Como usar", paragrafos: [
        "Encontre o seu regime, marque o que já fez e use o botão para imprimir ou salvar em PDF. As marcações ficam só na sua tela. Cada passo tem um guia com a explicação e as fontes.",
      ] },
      { titulo: "Fontes de cada passo", paragrafos: [
        "Crédito do estoque: LC 214, art. 381. Simples e regime de caixa: Resolução CGSN nº 196/2026. MEI: LC 238/2026 e Decreto 13.140/2026. Pessoa física: LC 214, art. 26, e Decreto 13.075/2026. Juros e multa: LC 214, art. 12, § 1º, II.",
      ], fontes: ["estoque381", "simplesCgsn196", "lc238", "decreto13140", "decreto13075", "notaDebitoJuros"] },
    ],
  },
  {
    slug: "o-que-muda-em-2027",
    titulo: "O que muda em 2027: split payment, Simples, CNPJ, aluguel, Imposto Seletivo e CIB",
    descricao: "As sete mudanças da reforma tributária que mais circulam nas redes, conferidas na lei e na Receita Federal: o que é verdade, o que é previsão e o que é exagero.",
    atualizadoEm: "2026-12-23",
    secoes: [
      { titulo: "Por que este resumo", paragrafos: [
        "Muitos posts sobre a reforma juntam regras certas com números sem contexto. Aqui cada ponto foi conferido na lei ou numa publicação da Receita Federal, com a fonte logo abaixo. Quando algo ainda é só previsão, dizemos isso.",
      ] },
      { titulo: "Atualização de 21/12/2026: cobrança adiada para 1º de março", paragrafos: [
        "O ministro Dias Toffoli, do STF, homologou em 21/12/2026 um acordo entre a União, o Comitê Gestor do IBS e entidades empresariais (ADIs 8.053 e 8.071). A cobrança da CBS, das novas alíquotas do IBS e do Imposto Seletivo passa de 1º de janeiro para 1º de março de 2027, em caráter excepcional e, segundo a decisão, improrrogável.",
        "Em janeiro e fevereiro de 2027 continuam os tributos de hoje: PIS, Cofins, IPI, IOF sobre seguros, ICMS e ISS. A decisão já vale. O ministro Flávio Dino pediu que o caso seja julgado no plenário presencial do STF, ainda sem data; se o plenário mudar a data, este guia e a calculadora são atualizados.",
        "A calculadora deste site já usa 1º/3/2027 como primeiro dia da CBS. A alíquota não mudou: 10,4% em 2027.",
      ], fontes: ["stfAdiamento", "stfAdiamentoGazeta"] },
      { titulo: "1. O imposto separado na hora do pagamento (split payment)", paragrafos: [
        "Verdade, com uma ressalva. No split payment, quem processa o Pix, o cartão ou o boleto separa a CBS e o IBS antes de o dinheiro cair na conta de quem vendeu. Segundo a Receita, em 2027 ele começa aos poucos, como opção, nas vendas entre empresas. A obrigatoriedade em 2028 é uma previsão da Receita e ainda não está em nenhuma norma.",
        "O imposto não fica maior por causa disso. O que muda é o momento: o dinheiro do imposto deixa de passar pelo seu caixa.",
      ], fontes: ["split2028", "splitTestes"], link: { href: "/artigos/split-payment", rotulo: "Split payment: como funciona e quando começa" } },
      { titulo: "2. Simples Nacional: o imposto conta na emissão da nota", paragrafos: [
        "Verdade. Pela Resolução CGSN nº 196/2026, a partir de 2027 a receita do Simples passa a contar, em regra, quando a nota é emitida, e não quando o dinheiro entra. Numa venda parcelada, o valor inteiro entra no mês da nota.",
        "Quem estava no regime de caixa inclui na apuração de dezembro de 2026 o que ainda não recebeu de vendas feitas até 31/12/2026. Quando esse dinheiro entrar depois, ele não é tributado de novo.",
      ], fontes: ["simplesCgsn196"], link: { href: "/artigos/simples-nacional-imposto-na-emissao-da-nota", rotulo: "Simples em 2027: o fim do regime de caixa" } },
      { titulo: "3. Autônomo acima de R$ 40,5 mil por ano precisa de CNPJ", paragrafos: [
        "Verdade. Quem vende ou presta serviço como pessoa física e recebe R$ 40,5 mil ou mais por ano passa a ser contribuinte da CBS e do IBS em 2027 e precisa de CNPJ e nota fiscal. Abaixo disso, a pessoa é nanoempreendedor: não é contribuinte e está dispensada do CNPJ e da nota da reforma até 31/12/2028.",
        "Para motorista e entregador de aplicativo, conta só 25% do que recebe, então o limite só é atingido com R$ 162 mil brutos por ano.",
      ], fontes: ["lei", "nanoempreendedor"], link: { href: "/artigos/preciso-de-cnpj-em-2027", rotulo: "Faça o teste “Preciso de CNPJ em 2027?”" } },
      { titulo: "4. O CNPJ da pessoa física, na prática", paragrafos: [
        "Verdade. A Receita chama de CNPJ da pessoa física: a inscrição é só um cadastro, e você continua pessoa física. Com ele, você emite nota de cada venda ou serviço e paga CBS e IBS.",
        "O Imposto de Renda continua do jeito que é, à parte. Os 27,5% são a alíquota da faixa mais alta da tabela e incidem só sobre a parte da renda que passa do limite dessa faixa, não sobre tudo. Este site calcula a CBS e o IBS; ele não calcula o Imposto de Renda nem compara com MEI e Simples. Essa comparação vale fazer com um contador.",
      ], fontes: ["cnpjPf"] },
      { titulo: "5. Aluguel e Airbnb", paragrafos: [
        "Verdade, mas o número de 44% engana. A pessoa física que aluga passa a pagar CBS e IBS quando, no ano anterior, teve mais de 3 imóveis alugados e recebeu mais de R$ 240 mil, ou quando passa de R$ 288 mil no próprio ano. Quem fica abaixo disso continua só com o Imposto de Renda.",
        "Aluguel por temporada (até 90 dias) segue as regras de hotelaria, com redução de 40% na alíquota. Em 2027 isso dá poucos pontos percentuais, porque o IBS ainda está em teste. Números como “até 44%” somam o Imposto de Renda na faixa mais alta com uma estimativa de 2033, quando o IBS estará completo e a alíquota cheia nem foi fixada ainda.",
      ], fontes: ["lei"], link: { href: "/artigos/aluguel-por-temporada-2027", rotulo: "Aluguel por temporada em 2027: quem paga e quanto" } },
      { titulo: "6. Imposto Seletivo", paragrafos: [
        "Verdade que ele começa em 2027: a cobrança começa em 1º de março (a Medida Provisória 1.399/2026 dizia 2 de fevereiro, mas o STF adiou em 21/12/2026), sobre cigarros, bebidas alcoólicas, bebidas açucaradas, automóveis, aeronaves, embarcações e bens minerais. Mas “mais caro na prateleira” não é automático em 2027: segundo a Fenacon, as alíquotas de 2027 repetem para carros, cigarros e bebidas as alíquotas atuais do IPI. O projeto que incorporou a MP foi enviado à sanção em 11/12/2026.",
        "Também é verdade que o IPI fica com alíquota zero para quase todos os produtos a partir de 2027. A exceção são os produtos com industrialização incentivada na Zona Franca de Manaus. Nos produtos do Seletivo, a Emenda Constitucional 143/2026 mantém o IPI até o Seletivo começar.",
      ], fontes: ["fenaconIs", "ajusteEc143", "transicao"], link: { href: "/imposto-seletivo", rotulo: "Ver a lista oficial de produtos com Imposto Seletivo" } },
      { titulo: "7. O “CPF do imóvel” (CIB)", paragrafos: [
        "Verdade. O CIB, Cadastro Imobiliário Brasileiro, dá um código único a cada imóvel do país. Nas capitais e no Distrito Federal ele já vale em 2026; nos demais municípios, a partir de janeiro de 2027. Quem cria o código é a prefeitura, ao enviar os dados do imóvel ao sistema nacional.",
        "O mesmo código passa a aparecer no cartório, nos impostos do imóvel, nas obras e nas operações de aluguel e venda. Na maioria dos casos, o dono não precisa fazer nada além de manter o cadastro do imóvel certo na prefeitura.",
      ], fontes: ["cib"], link: { href: "/artigos/cib-cpf-do-imovel", rotulo: "CIB, o “CPF do imóvel”: o que é e se você precisa fazer algo" } },
    ],
  },
  {
    slug: "split-payment",
    titulo: "Split payment: o imposto separado na hora do pagamento",
    descricao: "O que é o split payment da reforma tributária, quando começa (2027 opcional, 2028 previsto), o que muda no caixa da empresa e o que fazer agora.",
    atualizadoEm: "2026-12-14",
    secoes: [
      { titulo: "O que é", paragrafos: [
        "Hoje a empresa recebe o valor cheio da venda e paga o imposto depois, numa guia. Com o split payment, quem processa o pagamento (o banco, a maquininha ou a instituição do Pix) separa a parte da CBS e do IBS na hora e manda direto para o governo. O vendedor recebe o restante.",
        "Na lei, o nome é recolhimento na liquidação financeira (LC 214/2025). A Receita e o Comitê Gestor do IBS montaram uma plataforma pública que liga as instituições de pagamento ao governo; a documentação técnica saiu em junho de 2026.",
      ], fontes: ["lei", "splitManual"] },
      { titulo: "Quando começa", paragrafos: [
        "Os testes com as instituições de pagamento começaram em 15/10/2026 e, segundo a Receita, não afetam operações reais nem consumidores.",
        "Pelo que a Receita informou à imprensa em agosto de 2026, em 2027 o split payment começa aos poucos e como opção, nas vendas entre empresas. Nesse período a empresa pode escolher, venda a venda, entre o split e o recolhimento tradicional. A obrigatoriedade geral está prevista para 2028, mas essa data ainda não está em norma e depende de todos os meios de pagamento estarem prontos.",
      ], fontes: ["splitTestes", "split2028"] },
      { titulo: "O que muda no caixa", paragrafos: [
        "O imposto não aumenta por causa do split. O que muda é que o dinheiro do imposto deixa de passar pela sua conta. Quem usa esse valor como capital de giro até a data da guia vai sentir o caixa mais curto.",
        "Por isso o preço precisa ser formado já contando com a CBS e o IBS, e a previsão de caixa deve considerar o valor líquido que entra, não o bruto da venda.",
      ] },
      { titulo: "O que fazer agora", paragrafos: [
        "Pergunte ao seu banco e à sua maquininha como e quando vão oferecer o split, e combine com o contador se vale aderir em 2027 ou esperar. Use a calculadora deste site para ver quanto de CBS e IBS sai de cada venda: é a parte do imposto que o split vai separar. O valor exato separado também depende dos créditos e das regras de cada operação, que o site ainda não desconta.",
      ], fontes: ["motor"] },
    ],
  },
  {
    slug: "simples-nacional-imposto-na-emissao-da-nota",
    titulo: "Simples Nacional em 2027: o imposto passa a contar na emissão da nota",
    descricao: "A Resolução CGSN nº 196/2026 acaba com o regime de caixa no Simples: veja o que acontece com a venda parcelada e com o que você não recebeu até 31/12/2026.",
    atualizadoEm: "2026-12-14",
    secoes: [
      { titulo: "O que mudou", paragrafos: [
        "O Comitê Gestor do Simples Nacional publicou a Resolução CGSN nº 196, de 16 de novembro de 2026, que adapta o Simples à CBS e ao IBS. A partir de 1º de janeiro de 2027, a receita passa a contar, em regra, no faturamento, isto é, quando a nota fiscal é emitida, e não quando o dinheiro entra.",
      ], fontes: ["simplesCgsn196"] },
      { titulo: "Venda parcelada", paragrafos: [
        "Se você emite a nota de uma venda em várias parcelas, o valor inteiro da nota entra na apuração do mês em que ela foi emitida, mesmo que o cliente pague as parcelas nos meses seguintes. Isso pede caixa para pagar o DAS antes de receber tudo.",
      ], fontes: ["simplesCgsn196"] },
      { titulo: "Quem usava o regime de caixa", paragrafos: [
        "Quem apurava pelo regime de caixa precisa incluir na apuração de dezembro de 2026 os valores que ainda não recebeu de vendas feitas até 31/12/2026. Quando esse dinheiro entrar depois, ele não é tributado de novo.",
        "Na prática: levante o que você tem a receber até o fim do ano e separe dinheiro para o DAS de dezembro, que vence em janeiro de 2027.",
      ], fontes: ["simplesCgsn196"] },
      { titulo: "O que este site calcula", paragrafos: [
        "O site não calcula o DAS nem as faixas do Simples. Ele mostra a CBS e o IBS de uma venda pelo regime regular, o que ajuda na conversa com o contador sobre ficar no Simples ou recolher CBS e IBS por fora.",
      ], link: { href: "/artigos/reforma-no-simples-nacional", rotulo: "O que a reforma muda no Simples Nacional" } },
    ],
  },
  {
    slug: "credito-depende-do-fornecedor-2027",
    titulo: "Em 2027, o crédito de CBS depende do fornecedor: compare o custo, não só o preço",
    descricao: "Fornecedor do regime regular, do Simples ou irregular: quanto de CBS a sua empresa recupera em cada caso, com a conta da calculadora e os artigos da LC 214.",
    atualizadoEm: "2026-12-17",
    ferramenta: "exemplo-fornecedor",
    secoes: [
      { titulo: "Por que o fornecedor passa a pesar", paragrafos: [
        "Na CBS e no IBS, a empresa do regime regular (lucro real ou presumido) desconta do imposto das vendas o imposto que veio nas compras. Esse desconto é o crédito. O tamanho dele depende de quem vendeu para você: dois fornecedores com o mesmo preço podem deixar custos diferentes no seu caixa.",
        "O exemplo acima mostra a conta de uma loja de roupas. Com crédito cheio, a loja paga de CBS só a diferença entre a venda e a compra. Quando o crédito diminui, a CBS que a loja paga aumenta, mesmo com o preço da compra igual.",
      ], fontes: ["lei"] },
      { titulo: "Fornecedor do regime regular, em dia", paragrafos: [
        "O crédito é a CBS e o IBS destacados na nota de compra (LC 214/2025, art. 47, § 2º, I). É o caso do crédito cheio.",
        "A lei põe duas condições: a compra tem que estar numa nota fiscal eletrônica válida (art. 47, § 1º, II) e o imposto daquela compra tem que ter sido extinto, por exemplo pago pelo fornecedor ou separado no split payment (art. 47, caput, e art. 27).",
      ], fontes: ["lei"] },
      { titulo: "Fornecedor do Simples Nacional", paragrafos: [
        "Se o fornecedor paga a CBS e o IBS dentro do DAS, você recebe crédito só do valor que ele recolheu por esse regime (LC 214/2025, art. 47, § 9º, II, e LC 123/2006, art. 23, § 1º-A). A alíquota desse crédito vem informada na nota (LC 123/2006, art. 23, § 2º). Esse valor costuma ser menor que o de um fornecedor do regime regular e muda conforme a faixa de faturamento dele.",
        "O fornecedor do Simples pode escolher recolher a CBS e o IBS por fora do DAS, pelo regime regular, e continuar no Simples para os outros tributos (art. 41, §§ 3º e 4º). Nesse caso, o cliente dele tem crédito cheio, como no fornecedor regular.",
        "Este site não calcula o DAS nem as faixas do Simples. Por isso o exemplo não põe número no crédito do fornecedor do Simples: ele mostra só que a CBS paga pela loja fica entre o caso do crédito cheio e o caso sem crédito.",
      ], fontes: ["lei", "lc123"], link: { href: "/artigos/reforma-no-simples-nacional", rotulo: "O que a reforma muda no Simples Nacional" } },
      { titulo: "Fornecedor sem nota ou com imposto em aberto", paragrafos: [
        "Sem nota fiscal eletrônica válida, não há crédito. E, como a lei liga o crédito ao imposto da compra ter sido extinto, um fornecedor que não paga a CBS e o IBS pode deixar o cliente sem crédito (art. 47, caput). No pior caso, a sua empresa paga a CBS da venda inteira.",
        "Como essa conferência vai funcionar na prática em 2027, com o split payment ainda começando como opção, depende da regulamentação e dos sistemas da Receita. Acompanhe com o seu contador.",
      ], fontes: ["lei", "splitTestes"], link: { href: "/artigos/split-payment", rotulo: "Split payment: como funciona e quando começa" } },
      { titulo: "Se você compra: pergunte aos seus fornecedores", paragrafos: [
        "Liste os fornecedores que mais pesam nas suas compras e pergunte a cada um em que regime ele vai estar em 2027 e, se for do Simples, se vai recolher a CBS e o IBS por fora.",
        "Na cotação, compare o custo depois do crédito, e não só o preço. Um fornecedor um pouco mais caro, com crédito cheio, pode sair mais barato no fim; o contrário também acontece. Revise contratos longos que passam de janeiro de 2027 e guarde as notas de compra: o crédito vale por 5 anos (art. 54).",
      ], fontes: ["lei"], link: { href: "/artigos/credito-de-cbs-e-ibs", rotulo: "Crédito de CBS e IBS: o que é e quanto tempo vale" } },
      { titulo: "Se você é fornecedor do Simples: converse com seus clientes e com o contador", paragrafos: [
        "Se você vende para empresas do regime regular, seus clientes podem começar a comparar o crédito que você passa. Alguns podem preferir quem dá crédito cheio.",
        "Recolher a CBS e o IBS por fora pode resolver isso, mas muda a sua conta: você passa a apurar esses tributos como uma empresa do regime regular, com débitos e créditos, e o imposto que sai do seu caixa pode ser maior. Se você vende quase só para consumidor final, o crédito pesa pouco para o seu cliente. Avalie com o seu contador, com os números da sua empresa, e confira os prazos de opção no Portal do Simples Nacional.",
      ], fontes: ["simples", "lei"] },
      { titulo: "O que este site calcula", paragrafos: [
        "A calculadora mostra a CBS e o IBS de cada venda ou compra pelo regime regular, com a alíquota usada, a fonte e a memória de cálculo oficial. Ela ainda não desconta créditos de compras, não calcula o DAS e não escolhe o melhor fornecedor ou regime. Use as simulações para conversar com os fornecedores e com o contador.",
        "Este texto resume a lei para empresários e não é parecer jurídico ou contábil.",
      ], fontes: ["motor"] },
    ],
  },
  {
    slug: "aluguel-por-temporada-2027",
    titulo: "Aluguel por temporada (Airbnb) em 2027: quem paga CBS e IBS e quanto",
    descricao: "Locação de até 90 dias segue as regras de hotelaria, com redução de 40%. Veja quem passa a pagar, a conta de 2027 feita pela calculadora e de onde vem o “até 44%”.",
    atualizadoEm: "2026-12-14",
    ferramenta: "exemplo-hospedagem",
    secoes: [
      { titulo: "A regra", paragrafos: [
        "Pela LC 214/2025, art. 253, a locação de imóvel residencial por até 90 dias seguidos, feita por quem é contribuinte, é tributada pelas regras da hotelaria, e não pelas do aluguel residencial comum. A hotelaria tem a alíquota reduzida em 40% (art. 281, citado na memória de cálculo oficial).",
        "O aluguel residencial comum, por mais de 90 dias, tem regra diferente: redução de 70% e um redutor social por imóvel.",
      ], fontes: ["lei"] },
      { titulo: "Quem paga", paragrafos: [
        "A pessoa física passa a pagar CBS e IBS sobre aluguel quando, no ano anterior, teve mais de 3 imóveis alugados e recebeu mais de R$ 240 mil, ou quando passa de R$ 288 mil no próprio ano (art. 251). Desde a LC 227/2026, o que entra com temporada conta nesse limite (art. 253, § 2º). Os valores são corrigidos pelo IPCA.",
        "Quem tem poucos imóveis ou recebe menos que isso continua pagando só o Imposto de Renda sobre o aluguel. Empresas que fazem hospedagem seguem as regras de hotelaria normalmente.",
      ], fontes: ["lei", "guiaCnpjPf"], link: { href: "/artigos/preciso-de-cnpj-em-2027", rotulo: "Faça o teste “Preciso de CNPJ em 2027?”" } },
      { titulo: "De onde vem o “até 44%”", paragrafos: [
        "Esse número circula nas redes. Ele soma o Imposto de Renda da pessoa física na faixa mais alta (27,5%) com uma estimativa da CBS e do IBS de 2033, quando o IBS estará completo. Dois cuidados: a alíquota cheia de 2033 ainda não foi fixada, e os 27,5% do IR valem só para a parte da renda acima do limite da última faixa, não para tudo.",
        "Em 2027, a conta da CBS e do IBS é a do exemplo acima, feita pela calculadora com a alíquota oficial do ano. O IBS ainda está em teste (0,1%), então a carga desses dois tributos é bem menor que a projetada para 2033.",
      ] },
      { titulo: "O que fazer", paragrafos: [
        "Some quanto você recebeu de aluguel neste ano e quantos imóveis alugou: é isso que decide se você entra em 2027. Se entrar, a inscrição no CNPJ é da pessoa física, sem abrir empresa. Leve o exemplo e a memória de cálculo ao contador, que confirma o código do seu caso e calcula o Imposto de Renda, que este site não calcula.",
      ], fontes: ["cnpjPf"] },
    ],
  },
  {
    slug: "cib-cpf-do-imovel",
    titulo: "CIB, o “CPF do imóvel”: o que é e se você precisa fazer algo",
    descricao: "O Cadastro Imobiliário Brasileiro dá um código único a cada imóvel. Vale nas capitais em 2026 e nos demais municípios a partir de janeiro de 2027. Veja o que muda para o dono.",
    atualizadoEm: "2026-12-14",
    secoes: [
      { titulo: "O que é", paragrafos: [
        "O CIB (Cadastro Imobiliário Brasileiro) é um cadastro nacional de imóveis urbanos e rurais. Cada imóvel recebe um código de sete caracteres mais um dígito (no formato AAAAAAA-D). A obrigação de inscrição está na LC 214/2025, a lei da reforma.",
      ], fontes: ["cib", "lei"] },
      { titulo: "Quando vale", paragrafos: [
        "Imóveis urbanos nas capitais e no Distrito Federal: já em 2026. Imóveis urbanos nos demais municípios: a partir de janeiro de 2027. Imóveis rurais também precisam do CIB; quem tem imóvel no cadastro do Incra sem o código pede a criação no CNIR.",
      ], fontes: ["cib"] },
      { titulo: "Quem faz o cadastro", paragrafos: [
        "Quem gera o código é a prefeitura, ao enviar os dados do imóvel ao Sinter, o sistema nacional. Segundo a Receita, a princípio o dono só precisa manter o cadastro do imóvel atualizado na prefeitura. A inscrição é gratuita, e o código pode ser consultado na Plataforma Sinter. Se não encontrar, procure a prefeitura.",
      ], fontes: ["cib"] },
      { titulo: "Para que serve", paragrafos: [
        "O mesmo código passa a ser usado no registro em cartório, no pagamento de impostos do imóvel, no alvará de construção, no cadastro de obra na Receita e nas operações de aluguel e venda. Com um número único, as informações do imóvel ficam ligadas entre esses órgãos. Por isso vale conferir se o cadastro na prefeitura está certo e se os aluguéis estão declarados.",
      ], fontes: ["cib"], link: { href: "/artigos/aluguel-por-temporada-2027", rotulo: "Aluguel e temporada em 2027: quem paga CBS e IBS" } },
    ],
  },
  {
    slug: "ajuste-fiscal-cbs-ibs-imposto-seletivo-dezembro-2026",
    titulo: "Ajuste fiscal avança: o que acompanhar sobre CBS, IBS e Imposto Seletivo",
    descricao: "Emenda Constitucional 143 promulgada e projeto de arrecadação enviado à sanção. Entenda a ligação com o Imposto Seletivo e a transição dos créditos para a CBS.",
    atualizadoEm: "2026-12-13",
    secoes: [
      { titulo: "Atualização de 13/12/2026: votação concluída", paragrafos: [
        "As duas propostas terminaram de passar pelo Congresso. A PEC do ajuste fiscal virou a Emenda Constitucional 143/2026, promulgada em 11 de dezembro. Entre outros pontos, ela mantém a cobrança do IPI até o Imposto Seletivo entrar em vigor.",
        "O projeto de lei de arrecadação (PL 6.155/2026), que incorporou as alíquotas da medida provisória do Imposto Seletivo, foi aprovado pelo Senado em 10 de dezembro, voltou à Câmara para as emendas e foi enviado à sanção em 11 de dezembro. O Presidente tem até 4 de janeiro de 2027 para sancionar ou vetar. A medida provisória marcava o início da cobrança do Imposto Seletivo para 2 de fevereiro de 2027, mas uma decisão do STF de 21/12/2026 adiou o início para 1º de março de 2027, junto com a CBS e o IBS.",
        "As seções abaixo são o texto original de 10/12/2026 e descrevem as etapas daquele dia.",
      ], fontes: ["ajusteEc143", "ajusteSancao", "fenaconIs"] },
      { titulo: "O que foi aprovado em cada Casa", paragrafos: [
        "O pacote de ajuste fiscal avançou no Congresso, mas por dois caminhos diferentes. A Câmara aprovou na noite de quarta-feira, 9 de dezembro, o projeto de lei com medidas de arrecadação, que segue ao Senado. Já a PEC do ajuste fiscal foi aprovada pelo Senado em dois turnos nesta quinta-feira, 10, e encaminhada à Câmara, segundo o SBT News.",
        "Esta atualização reúne a cobertura publicada em 10/12/2026. Nas fontes consultadas, a aprovação da PEC está registrada no Senado; a aprovação pelos deputados refere-se ao projeto de lei. A tramitação de um texto não conclui automaticamente a do outro.",
      ], fontes: ["ajusteReuters", "ajusteSbt"] },
      { titulo: "O ponto mais próximo da reforma tributária: Imposto Seletivo", paragrafos: [
        "Segundo a Reuters e a Agência Câmara, o relator incorporou ao projeto de arrecadação o texto da medida provisória do Imposto Seletivo. Essa é uma ligação direta entre a votação do pacote fiscal e a regulamentação dos tributos sobre o consumo acompanhada pelo Calcula Reforma.",
        "Para quem vende produtos alcançados pelo Seletivo, vale acompanhar a redação que sair do Senado, as condições de incidência e as datas de produção de efeitos. A notícia da aprovação na Câmara, isoladamente, não permite tratar todas as disposições do projeto como definitivas.",
      ], fontes: ["ajusteReuters", "ajusteCamara"] },
      { titulo: "Créditos de PIS e Cofins na transição para a CBS", paragrafos: [
        "A Agência Senado informou, na cobertura do relatório da PEC publicada às 01h37 de 10 de dezembro, a inclusão de uma previsão de compensação de créditos de PIS e Cofins com débitos da CBS. Essa reportagem descreve uma etapa anterior à conclusão da votação do Senado; ela não comprova, sozinha, a redação definitiva nem uma autorização já em vigor.",
        "Para uma empresa com saldo credor, a providência prática é reunir a escrituração e os documentos que demonstram a origem dos créditos. Antes de usá-los em uma compensação, será necessário conferir com o contador a regra aplicável, os requisitos e os procedimentos vigentes. Uma previsão em relatório não basta para lançar o crédito como disponível.",
      ], fontes: ["ajusteSenado"] },
      { titulo: "Tributos diferentes pedem contas separadas", paragrafos: [
        "A Reuters também registra no projeto aprovado pela Câmara medidas sobre tributação de bancos e grandes plataformas digitais. Esses temas ajudam a explicar o objetivo de arrecadação do pacote, mas não devem ser somados automaticamente à CBS e ao IBS de uma venda simulada.",
        "A calculadora do site estima os tributos da operação dentro da cobertura informada no resultado. Ela não transforma o conjunto de medidas do ajuste fiscal em uma alíquota única para toda empresa, nem fecha a apuração mensal com todos os impostos, créditos e ajustes do negócio.",
      ], fontes: ["ajusteReuters", "motor"] },
      { titulo: "Como usar a notícia no planejamento de 2027", paragrafos: [
        "Separe três perguntas: qual texto foi aprovado, qual etapa legislativa ainda falta e a partir de quando cada regra produz efeitos. Isso evita mudar preços ou emitir notas com base em uma manchete que reúne medidas com tramitações diferentes.",
        "Na simulação, confira o produto ou serviço, a classificação tributária e a data da operação. Leia a alíquota, seu status e a versão apresentados no resultado; não substitua esses dados por um percentual encontrado em uma notícia sobre outro tributo.",
        "Use o botão abaixo para simular uma venda e leve a memória de cálculo ao contador. Se a dúvida envolver saldo antigo de PIS/Cofins, compensação, apuração mensal ou uma etapa de incidência do Imposto Seletivo que a ferramenta não cobre, mantenha essa análise separada do resultado simulado.",
      ], fontes: ["motor"] },
    ],
  },
  {
    slug: "preciso-de-cnpj-em-2027",
    titulo: "Preciso de CNPJ em 2027? Quem passa a ser obrigado com a reforma",
    descricao: "Autônomo, motorista de aplicativo, quem aluga ou vende imóveis e produtor rural: veja quem precisa de CNPJ e nota a partir de 1º de janeiro de 2027, quem fica de fora e o que diz a lei. Faça o teste.",
    atualizadoEm: "2026-12-14",
    ferramenta: "teste-cnpj",
    secoes: [
      { titulo: "A resposta curta", paragrafos: [
        "Nem todo mundo. A partir de 1º de janeiro de 2027, precisa se inscrever no CNPJ e emitir nota fiscal eletrônica a pessoa física que passa a ser contribuinte da CBS e do IBS. Contribuinte é quem vende ou presta serviço com frequência ou em volume que caracterize atividade econômica, acima dos limites da lei.",
        "A data era julho de 2026 e foi adiada para 2027 pelo Decreto nº 13.075/2026 (CBS) e pela Resolução CGIBS nº 13/2026 (IBS). O adiamento mudou só a data: a obrigação continua.",
      ], fontes: ["cnpjPf", "lei"] },
      { titulo: "CNPJ de pessoa física não é abrir empresa", paragrafos: [
        "Segundo a Receita Federal, a inscrição tem finalidade só cadastral: não muda a natureza jurídica da pessoa nem a equipara a uma empresa. Você continua pessoa física, mas passa a ter um número no CNPJ para emitir as notas e recolher a CBS e o IBS.",
      ], fontes: ["cnpjPf"] },
      { titulo: "Autônomo, profissional liberal e aplicativo", paragrafos: [
        "Quem presta serviço ou vende por conta própria passa a ser contribuinte quando recebe R$ 40,5 mil ou mais por ano. Esse valor é metade do limite do MEI (R$ 81 mil). Abaixo dele, a pessoa é nanoempreendedor (LC 214, art. 26).",
        "Para motorista e entregador de aplicativo, conta só 25% do valor bruto recebido. Na prática, o limite é atingido com R$ 162 mil brutos por ano.",
        "O nanoempreendedor não é contribuinte e está dispensado de se inscrever no CNPJ e de emitir a nota da reforma até 31/12/2028 (Ato Conjunto RFB/CGIBS nº 6/2026), a menos que escolha o regime regular.",
      ], fontes: ["lei", "nanoempreendedor"] },
      { titulo: "Quem aluga ou vende imóveis", paragrafos: [
        "Aluguel: entra quem, no ano anterior, alugou mais de 3 imóveis diferentes e recebeu mais de R$ 240 mil. Também entra, no próprio ano, quem recebe mais de R$ 288 mil (o limite mais 20%), com qualquer número de imóveis (LC 214, art. 251, § 2º). Os valores são corrigidos mês a mês pelo IPCA (§ 5º), então o limite que vale em 2027 é um pouco maior. Quem tinha 5 imóveis e recebeu R$ 200 mil no ano passado não entra por esse ano, mas entra se passar do limite do próprio ano.",
        "Venda: entra quem vende mais de 3 imóveis que tinha comprado havia menos de 5 anos, ou mais de 1 imóvel construído pela própria pessoa, no ano anterior ou no próprio ano. Nesse caso o valor não importa.",
        "Aluguel tem redução de 70% na alíquota e, no residencial, um redutor social de R$ 600 por imóvel por mês. A calculadora deste site aplica a redução de 70%, mas ainda não desconta o redutor social.",
        "Aluguel por temporada (até 90 dias) conta nesse limite e, para quem é contribuinte, segue as regras de hotelaria, com redução de 40% em vez de 70% (LC 214, art. 253).",
        "Perto de algum desses limites, o teste acima não conclui: ele pede para você confirmar com um contador o valor corrigido do mês.",
      ], fontes: ["lei", "guiaCnpjPf"], link: { href: "/artigos/aluguel-por-temporada-2027", rotulo: "Aluguel por temporada em 2027: quem paga e quanto" } },
      { titulo: "Produtor rural", paragrafos: [
        "O produtor rural pessoa física é contribuinte quando a receita chega a R$ 3,6 milhões por ano (valor corrigido pelo IPCA) ou quando escolhe o regime regular. Quem não é contribuinte está dispensado de se inscrever no CNPJ até 31/12/2028 e usa o CPF nesse período (Ato Conjunto RFB/CGIBS nº 8/2026).",
      ], fontes: ["guiaCnpjPf"] },
      { titulo: "Quem fica de fora", paragrafos: [
        "Quem só tem salário com carteira assinada, aposentadoria, pensão ou investimentos não vira contribuinte por isso. Quem já é MEI já tem CNPJ e continua no Simples Nacional. Empresas já têm CNPJ e seguem as regras do seu regime.",
      ], fontes: ["cnpjPf"] },
      { titulo: "Como fazer a inscrição", paragrafos: [
        "A inscrição é grátis e está aberta desde 30/11/2026 no Portal de Serviços da Receita Federal, com conta gov.br nível prata ou ouro. Autônomos e demais pessoas físicas usam o aplicativo \"CNPJ Pessoa Física com Atividade Econômica\"; o produtor rural usa o Coletor Nacional do CNPJ. Profissões com conselho de classe pedem a declaração de regularidade.",
      ], fontes: ["cnpjPf", "guiaCnpjPf"] },
      { titulo: "E quanto de imposto?", paragrafos: [
        "Quem entra passa a ter CBS e IBS sobre o que vende, no regime regular. Profissões regulamentadas, como advocacia, contabilidade e saúde, têm redução na alíquota. Simule uma venda na calculadora deste site para ver a conta com o artigo da lei.",
        "O Imposto de Renda continua à parte, como hoje. Este site calcula a CBS e o IBS, não o Imposto de Renda.",
        "Converse com um contador antes de decidir: para alguns autônomos, abrir um MEI ou entrar no Simples Nacional pode sair mais barato. Este site ainda não calcula esses dois regimes.",
      ], fontes: ["motor"] },
    ],
  },
  {
    slug: "como-calcular-cbs-e-ibs",
    titulo: "Como calcular CBS e IBS de uma venda",
    descricao: "Entenda a base de cálculo, o enquadramento da operação e o que conferir no resultado da simulação.",
    atualizadoEm: "2026-11-25",
    secoes: [
      { titulo: "Comece pela operação", paragrafos: [
        "Para simular uma venda, informe o produto ou serviço, o valor e o município solicitado no formulário. A busca sugere uma classificação tributária. Confira se a descrição corresponde ao que você vende: atividades parecidas podem ter tratamentos diferentes.",
        "O site cobre operações do regime regular. Ele usa um porte em TypeScript da calculadora publicada pela Receita Federal, conferido por testes de comparação. A versão do motor aparece no resultado.",
      ], fontes: ["motor"] },
      { titulo: "Confira a base e a alíquota efetiva", paragrafos: [
        "Na conta percentual básica, o tributo é a base de cálculo multiplicada pela alíquota efetiva. Essa alíquota considera a redução aplicável à operação. Regimes específicos e ajustes da base exigem regras próprias, por isso o enquadramento faz diferença.",
        "O resultado da calculadora mostra CBS, IBS estadual e IBS municipal separadamente. Abra a memória de cálculo para conferir os valores usados, a redução e o fundamento legal. A versão da tabela permite identificar quais alíquotas entraram na simulação.",
      ], fontes: ["lei", "motor"] },
      { titulo: "Use o resultado para planejar", paragrafos: [
        "Guarde as informações da operação e leve o resultado ao contador. O valor de uma venda simulada não fecha a apuração mensal da empresa: a versão atual do site não desconta créditos de compras nem calcula todos os tributos do negócio.",
        "Se o motor recusar o item, revise o motivo apresentado. Mudar o código apenas para obter uma redução pode produzir um enquadramento incorreto.",
      ] },
    ],
  },
  {
    slug: "quanto-vou-pagar-em-2027",
    titulo: "Quanto vou pagar de CBS e IBS em 2027?",
    descricao: "Veja por que o valor depende das operações, do regime da empresa e dos créditos das compras.",
    atualizadoEm: "2026-12-13",
    secoes: [
      { titulo: "Separe venda e apuração do mês", paragrafos: [
        "A calculadora estima CBS e IBS sobre uma venda. Para saber quanto a empresa recolherá no mês, também é preciso considerar os créditos admitidos, ajustes e o regime de apuração. A soma das simulações não equivale automaticamente à guia de pagamento.",
        "O tipo de operação influencia o tratamento tributário. Antes de comparar cenários, confira com o contador o produto ou serviço, a classificação e as condições para qualquer redução.",
      ], fontes: ["lei", "glossario"] },
      { titulo: "Confira as premissas de 2027", paragrafos: [
        "A tabela de alíquotas do site está versionada e cada revisão fica registrada com data. O resultado informa o percentual utilizado, seu status e as fontes. Use essas informações ao comparar uma simulação antiga com uma nova.",
        "Evite transformar uma estimativa em preço definitivo sem revisar as premissas. Alterações de alíquota ou de enquadramento podem mudar o resultado. A documentação da tabela mantém as pendências de conferência.",
      ] },
      { titulo: "Monte um cenário com seus dados", paragrafos: [
        "Separe vendas representativas do seu negócio e simule cada atividade. Identifique quais itens a ferramenta consegue calcular e quais exigem análise específica. Depois reúna os documentos de compras para o contador avaliar os créditos.",
        "O simulador atual não apura o DAS do Simples Nacional e não promete economia. O resultado ajuda a discutir uma operação concreta.",
      ], link: { href: "/artigos/comparar-2026-e-2027", rotulo: "Compare o PIS/Cofins de 2026 com a CBS de 2027" } },
    ],
  },
  {
    slug: "linha-do-tempo-2026-a-2033",
    titulo: "Reforma tributária: linha do tempo de 2026 a 2033",
    descricao: "Acompanhe a entrada de CBS e IBS e a substituição gradual dos tributos sobre o consumo.",
    atualizadoEm: "2026-12-14",
    secoes: [
      { titulo: "2026: fase de teste", paragrafos: [
        "A transição começa com testes de CBS e IBS. A legislação prevê tratamento próprio para o recolhimento e para o cumprimento das obrigações acessórias nessa etapa. A empresa deve acompanhar as orientações aplicáveis aos seus documentos fiscais.",
      ], fontes: ["transicao"] },
      { titulo: "2027 e 2028: CBS e início do IBS", paragrafos: [
        "A CBS substitui PIS e Cofins. O IBS tem cobrança de transição de 0,1%, enquanto a CBS tem redutor de 0,1 ponto percentual. O Imposto Seletivo começa em 2027. O IPI tem alíquotas reduzidas a zero, preservadas as exceções ligadas à Zona Franca de Manaus.",
        "Também em 2027: o split payment começa aos poucos e como opção nas vendas entre empresas (a obrigatoriedade está prevista para 2028, ainda sem norma), o Simples Nacional passa a contar a receita na emissão da nota, e o CIB, o “CPF do imóvel”, chega aos municípios fora das capitais.",
      ], fontes: ["transicao", "split2028", "simplesCgsn196", "cib"], link: { href: "/artigos/o-que-muda-em-2027", rotulo: "O que muda em 2027, ponto por ponto" } },
      { titulo: "2029 a 2032: substituição gradual", paragrafos: [
        "O IBS avança enquanto ICMS e ISS são reduzidos gradualmente. A convivência dos tributos exige conferir o ano da operação ao planejar preços e configurar a emissão de notas.",
      ], fontes: ["transicao"] },
      { titulo: "2033: conclusão da transição do consumo", paragrafos: [
        "O novo modelo passa a valer integralmente, com a extinção de ICMS e ISS. Esse calendário trata da substituição dos tributos sobre o consumo; não significa o fim de todos os impostos pagos pela empresa.",
        "A calculadora deste site está preparada para as alíquotas de 2027 cadastradas na sua tabela. Ela não projeta automaticamente a carga de todos os anos da transição.",
      ], fontes: ["transicao"] },
    ],
  },
  {
    slug: "reforma-no-simples-nacional",
    titulo: "O que a reforma muda no Simples Nacional",
    descricao: "Entenda a permanência no Simples, a opção pelo regime regular de CBS e IBS e os limites desta calculadora.",
    atualizadoEm: "2026-12-14",
    secoes: [
      { titulo: "O Simples continua", paragrafos: [
        "A reforma incorpora CBS e IBS ao Simples Nacional. A empresa pode permanecer no regime e, observadas as regras de opção, recolher esses dois tributos pelo regime regular, fora do DAS. Essa possibilidade é conhecida como Simples híbrido.",
      ], fontes: ["simples"] },
      { titulo: "As escolhas têm efeitos diferentes", paragrafos: [
        "Ingressar no Simples e escolher a apuração regular de CBS e IBS são decisões distintas. Antes de optar, o contador precisa avaliar as compras, os clientes e as regras de crédito. O perfil da operação influencia o efeito da escolha.",
        "Consulte o Portal do Simples Nacional para os prazos atuais e os procedimentos de opção e renúncia. Os calendários podem ser alterados por novas resoluções; este artigo não recebe nem formaliza pedidos.",
      ], fontes: ["simples", "lei"] },
      { titulo: "Receita na emissão da nota a partir de 2027", paragrafos: [
        "A Resolução CGSN nº 196/2026 fez a receita do Simples contar, em regra, quando a nota é emitida, e acabou com o regime de caixa. O que não foi recebido até 31/12/2026 entra na apuração de dezembro de 2026.",
      ], fontes: ["simplesCgsn196"], link: { href: "/artigos/simples-nacional-imposto-na-emissao-da-nota", rotulo: "Simples em 2027: o fim do regime de caixa" } },
      { titulo: "O que o simulador consegue mostrar", paragrafos: [
        "Este site calcula operações do regime regular. Não apura o DAS, não calcula as faixas do Simples e não escolhe o regime mais vantajoso para a empresa. Uma simulação isolada de CBS e IBS não é uma comparação completa entre regimes.",
        "Se sua empresa é do Simples, use os artigos para entender os termos e leve as dúvidas ao contador antes de usar o resultado no planejamento tributário.",
      ] },
    ],
  },
  {
    slug: "o-que-e-cclasstrib",
    titulo: "O que é cClassTrib e por que ele importa",
    descricao: "Entenda a classificação tributária de CBS e IBS e os cuidados ao escolher o código da operação.",
    atualizadoEm: "2026-11-25",
    secoes: [
      { titulo: "Um código para o tratamento tributário", paragrafos: [
        "O cClassTrib identifica a classificação tributária de CBS e IBS de um item do documento fiscal. A tabela associa o código à descrição do tratamento e a indicadores usados no preenchimento e na validação da nota.",
        "Ele deve ser interpretado junto com o CST de CBS e IBS e com as características da operação. A descrição comercial, sozinha, pode não ser suficiente para definir o enquadramento.",
      ], fontes: ["informe"] },
      { titulo: "Confira a tabela e a vigência", paragrafos: [
        "O Portal NF-e publica as tabelas oficiais e suas atualizações. Ao revisar uma nota ou configurar o emissor, confira a versão aplicável, a descrição do código e as condições previstas na legislação.",
        "A busca por atividades deste site usa um dicionário próprio para sugerir códigos. A sugestão facilita a simulação e precisa ser conferida antes de ser usada em uma nota fiscal.",
      ], fontes: ["nfe"] },
      { titulo: "Quando o código não combina com o item", paragrafos: [
        "A calculadora pode recusar uma combinação de produto ou serviço e classificação. Leia o motivo exibido e confira os códigos com o contador. Escolher um código diferente apenas para conseguir um cálculo pode esconder um erro de classificação.",
        "A memória de cálculo e a versão do motor ajudam a reproduzir a simulação. Elas não substituem a análise das condições legais da operação.",
      ], fontes: ["motor"] },
    ],
  },
  {
    slug: "guardar-historico-reforma-tributaria",
    titulo: "Preciso guardar histórico na reforma tributária? O que a LC 214 diz",
    descricao: "Prazo de 5 anos dos créditos de CBS e IBS, apuração assistida, guarda de documentos e o que é exagero, com os artigos da lei.",
    atualizadoEm: "2026-11-30",
    secoes: [
      { titulo: "A lei não manda comprar sistema", paragrafos: [
        "A obrigação da empresa continua sendo emitir notas, escriturar e guardar os documentos fiscais. Nenhum artigo da LC 214/2025 obriga a usar um sistema de histórico ou um simulador. Frases como \"sem histórico você vai ser multado\" ou \"guarde por 10 anos\" não têm base na lei.",
        "Os comprovantes da escrituração que repercutem em anos futuros continuam guardados até a decadência, como já acontecia antes da reforma (art. 336). Em regra, isso significa 5 anos.",
      ], fontes: ["lei"] },
      { titulo: "Crédito de CBS e IBS tem prazo", paragrafos: [
        "O direito de usar um crédito de CBS ou IBS acaba 5 anos depois do período seguinte ao da apropriação do crédito (art. 54). Quem não sabe de que mês veio cada crédito corre o risco de deixar valores vencerem.",
        "O crédito depende de documento fiscal eletrônico idôneo e de o imposto da etapa anterior ter sido extinto, em regra pago (art. 47). Por isso o histórico de notas e pagamentos sustenta o crédito.",
      ], fontes: ["lei", "glossario"] },
      { titulo: "Apuração assistida: conferir é o que importa", paragrafos: [
        "Na apuração assistida, o governo apresenta o saldo do período para a empresa. Se a empresa confirmar, o valor vira confissão de dívida. Se ela não se manifestar no prazo, o saldo apresentado é presumido correto (art. 46).",
        "Ter números próprios, organizados por mês, é o jeito mais simples de conferir essa proposta a tempo. Leve a conferência ao contador antes do fim do prazo.",
      ], fontes: ["lei"] },
      { titulo: "Créditos antigos de PIS e Cofins", paragrafos: [
        "Os créditos de PIS e Cofins que não forem usados até a extinção dessas contribuições continuam válidos no mesmo prazo e podem abater a CBS, desde que estejam registrados na escrituração (art. 378). Na virada de 2027, vale saber quanto a empresa tinha de crédito antigo.",
      ], fontes: ["lei"] },
      { titulo: "Onde este site ajuda e onde não ajuda", paragrafos: [
        "Quem tem conta guarda cada cálculo com a versão da calculadora e da tabela de alíquotas usadas, para comparar meses e levar ao contador. Esse histórico é uma ferramenta de conferência: não é escrituração, não é livro fiscal e não substitui as notas fiscais.",
        "Este texto resume a lei para empresários e não é parecer jurídico ou contábil. Antes de decidir, confirme com o seu contador.",
      ] },
    ],
  },
  {
    slug: "como-se-preparar-para-2027",
    titulo: "Como se preparar para 2027: 7 passos para o dono de empresa",
    descricao: "Lista prática para chegar a 2027 com notas, preços e créditos em ordem, sem prometer economia e com as fontes oficiais.",
    atualizadoEm: "2026-11-30",
    secoes: [
      { titulo: "1. Saiba o que muda em 2027", paragrafos: [
        "Em 2027 a CBS substitui PIS e Cofins, o IBS tem uma cobrança de transição pequena e o Imposto Seletivo começa. ICMS e ISS só passam a cair a partir de 2029. A linha do tempo completa está no guia de 2026 a 2033.",
      ], fontes: ["transicao"] },
      { titulo: "2. Liste o que você vende", paragrafos: [
        "Separe os produtos e serviços que mais pesam no faturamento. Para cada um, simule uma venda na calculadora e anote se há redução e qual artigo da lei a fundamenta. Itens que a calculadora não conseguir calcular precisam de análise do contador.",
      ], fontes: ["motor"] },
      { titulo: "3. Confira a classificação das notas", paragrafos: [
        "Cada item da nota passa a levar a classificação tributária de CBS e IBS (cClassTrib). Pergunte ao fornecedor do seu emissor de notas quando os campos novos estarão disponíveis e confira os códigos com o contador.",
      ], fontes: ["nfe", "informe"] },
      { titulo: "4. Organize os créditos", paragrafos: [
        "Na CBS e no IBS, a empresa desconta créditos das compras quando a lei permite. Guarde as notas de compra e saiba de que mês veio cada crédito: ele vale por 5 anos. Pergunte ao contador quanto sobra de crédito de PIS e Cofins na virada.",
      ], fontes: ["lei", "glossario"] },
      { titulo: "5. Revise preços com cuidado", paragrafos: [
        "O imposto de uma venda não é o imposto do mês, porque os créditos entram na conta. Antes de mudar preço, compare cenários com o contador. Evite repassar um número tirado de uma única simulação.",
      ] },
      { titulo: "6. Prepare-se para conferir a apuração", paragrafos: [
        "Com a apuração assistida, o governo vai propor o saldo do período. Se a empresa não se manifestar no prazo, o valor proposto vale. Combine com o contador quem confere e com quais números.",
      ], fontes: ["lei"] },
      { titulo: "7. Acompanhe a alíquota", paragrafos: [
        "A alíquota de referência da CBS é fixada pelo Senado e ainda pode mudar. A calculadora deste site mostra em cada resultado a alíquota usada, o status e a fonte. Refaça as simulações importantes quando a tabela for atualizada.",
      ], fontes: ["lei"] },
    ],
  },
  {
    slug: "credito-de-cbs-e-ibs",
    titulo: "Crédito de CBS e IBS: o que é, quando nasce e quanto tempo vale",
    descricao: "Entenda a não cumulatividade da CBS e do IBS, as condições para usar o crédito e o prazo de 5 anos previsto na LC 214.",
    atualizadoEm: "2026-11-30",
    secoes: [
      { titulo: "O que é o crédito", paragrafos: [
        "CBS e IBS são não cumulativos: o imposto pago nas etapas anteriores pode ser descontado do imposto das vendas da empresa, quando a lei admite. Esse valor descontável é o crédito.",
        "Por isso o imposto de uma venda, sozinho, não diz quanto a empresa vai recolher no mês. A conta do período considera débitos das vendas, créditos das compras e ajustes.",
      ], fontes: ["glossario", "lei"] },
      { titulo: "Quando o crédito pode ser usado", paragrafos: [
        "Em regra, o crédito exige documento fiscal eletrônico idôneo e que o imposto da etapa anterior tenha sido extinto, por exemplo pago (art. 47). Uma compra não gera crédito aproveitável automaticamente: há exceções e vedações na lei.",
      ], fontes: ["lei"], link: { href: "/artigos/credito-depende-do-fornecedor-2027", rotulo: "Em 2027, o crédito depende do fornecedor" } },
      { titulo: "Prazo de 5 anos", paragrafos: [
        "O direito de usar o crédito acaba após 5 anos, contados do primeiro dia do período seguinte ao da apropriação (art. 54). Controlar a origem de cada crédito por mês evita perder valores.",
        "Créditos antigos de PIS e Cofins registrados na escrituração continuam válidos no mesmo prazo e podem abater a CBS (art. 378).",
      ], fontes: ["lei"] },
      { titulo: "O que esta calculadora faz", paragrafos: [
        "A calculadora estima CBS e IBS de uma venda, com a memória de cálculo oficial. A versão atual não desconta créditos de compras nem fecha a apuração do mês. Leve as simulações e as notas de compra ao contador.",
      ], fontes: ["motor"] },
    ],
  },
  {
    slug: "o-que-e-cbs",
    titulo: "O que é CBS: o imposto que substitui PIS e Cofins em 2027",
    descricao: "CBS em linguagem simples: quem cobra, o que substitui, como fica em 2027 e onde conferir a alíquota usada na simulação.",
    atualizadoEm: "2026-11-30",
    secoes: [
      { titulo: "CBS em uma frase", paragrafos: [
        "CBS é a Contribuição sobre Bens e Serviços, de competência federal. Ela substitui PIS e Cofins a partir de 2027, dentro da reforma tributária do consumo.",
        "Ao lado dela estão o IBS, de estados e municípios, que substitui ICMS e ISS aos poucos até 2033, e o Imposto Seletivo, sobre bens e serviços prejudiciais à saúde ou ao meio ambiente.",
      ], fontes: ["transicao", "lei"] },
      { titulo: "Como fica em 2026, 2027 e 2028", paragrafos: [
        "Em 2026 a CBS e o IBS funcionam em fase de teste. Em 2027 e 2028 a CBS é cobrada pela alíquota de referência com redutor de 0,1 ponto percentual, enquanto o IBS tem uma cobrança de transição de 0,1%.",
      ], fontes: ["transicao"] },
      { titulo: "Qual é a alíquota", paragrafos: [
        "A alíquota de referência é fixada por resolução do Senado. Algumas operações têm redução prevista em lei, então a alíquota efetiva pode ser menor que a de referência.",
        "Este artigo não repete o percentual porque ele ainda pode mudar. Cada resultado da calculadora mostra a alíquota usada, o status (definitiva ou provisória) e a fonte.",
      ], fontes: ["lei"] },
      { titulo: "Como ver a CBS de uma venda", paragrafos: [
        "Na calculadora, escreva o que você vende e o valor. O resultado separa CBS, IBS estadual e IBS municipal, com a redução aplicada e o artigo da lei. É uma estimativa de uma venda; a apuração do mês considera créditos e é feita com o contador.",
      ], fontes: ["motor"] },
    ],
  },
];

export const GLOSSARIO: { id: string; termo: string; definicao: string; fontes: Fonte[] }[] = [
  { id: "cbs", termo: "CBS", definicao: "Contribuição sobre Bens e Serviços, de competência federal. Substitui PIS e Cofins na transição da reforma do consumo.", fontes: ["transicao"] },
  { id: "ibs", termo: "IBS", definicao: "Imposto sobre Bens e Serviços, de competência compartilhada entre estados, municípios e Distrito Federal. Substitui ICMS e ISS gradualmente.", fontes: ["transicao"] },
  { id: "is", termo: "IS", definicao: "Imposto Seletivo. Tributo federal sobre bens e serviços prejudiciais à saúde ou ao meio ambiente, nas hipóteses previstas em lei.", fontes: ["lei"] },
  { id: "credito", termo: "Crédito", definicao: "Valor que o contribuinte pode aproveitar para abater débitos de CBS ou IBS quando atende às condições legais. Uma compra não gera crédito aproveitável automaticamente.", fontes: ["glossario"] },
  { id: "nao-cumulatividade", termo: "Não cumulatividade", definicao: "Sistema que permite descontar créditos admitidos de etapas anteriores dos débitos das operações seguintes, evitando a cobrança acumulada ao longo da cadeia.", fontes: ["glossario"] },
  { id: "split-payment", termo: "Split payment", definicao: "Recolhimento em que o valor do tributo é separado na liquidação financeira do pagamento. A aplicação depende das regras e das etapas de implementação; não significa separar imposto em todo pagamento desde já.", fontes: ["lei"] },
  { id: "cib", termo: "CIB", definicao: "Cadastro Imobiliário Brasileiro, o “CPF do imóvel”: um código único para cada imóvel urbano ou rural, gerado a partir dos dados que a prefeitura envia ao Sinter. Vale nas capitais em 2026 e nos demais municípios a partir de janeiro de 2027.", fontes: ["cib"] },
  { id: "aliquota-de-referencia", termo: "Alíquota de referência", definicao: "Percentual de referência fixado por resolução do Senado conforme as regras legais. A alíquota efetiva de uma operação pode ser diferente, por exemplo quando há redução prevista para aquele enquadramento.", fontes: ["lei"] },
  { id: "apuracao-assistida", termo: "Apuração assistida", definicao: "Forma de apurar a CBS e o IBS em que o fisco soma os débitos das notas de venda e os créditos das notas de compra e mostra o saldo do mês para a empresa conferir. A nota fiscal passa a ser a base da conta.", fontes: ["lei", "glossario"] },
  { id: "nao-cumulatividade-plena", termo: "Não cumulatividade plena", definicao: "Regra da CBS e do IBS: dá crédito de tudo o que a empresa compra com imposto pago, menos o que a lei proíbe, como bens de uso pessoal. No PIS, na Cofins e no ICMS, só dava crédito o que a lei listava.", fontes: ["lei"] },
  { id: "aliquota-zero-isencao", termo: "Alíquota zero e isenção", definicao: "Nas duas, a venda não paga CBS e IBS. A diferença está nas compras: com alíquota zero, a empresa mantém o crédito do que comprou; com isenção, em regra, perde esse crédito.", fontes: ["lei"] },
  { id: "ibs-uf-municipio", termo: "IBS UF e IBS Município", definicao: "As duas partes do IBS que aparecem separadas na nota: a do estado e a do município. O IBS pertence ao lugar de quem compra (o destino), e por isso a nota mostra cada parte.", fontes: ["lei", "nfe"] },
  { id: "nota-de-debito-credito", termo: "Nota de débito e nota de crédito", definicao: "Documentos fiscais que ajustam uma venda já feita: a nota de débito aumenta a CBS e o IBS (por exemplo, juros de atraso cobrados do cliente) e a nota de crédito diminui (por exemplo, um desconto dado depois). Ficam ligadas à nota original.", fontes: ["lei", "notaDebitoJuros"] },
  { id: "credito-presumido-estoque", termo: "Crédito presumido do estoque", definicao: "Crédito de CBS de 9,25% sobre o estoque de 31/12/2026 para quem estava no PIS/Cofins cumulativo, usado em 12 parcelas mensais (LC 214, art. 381).", fontes: ["estoque381"] },
  { id: "nanoempreendedor", termo: "Nanoempreendedor", definicao: "Pessoa física que não é MEI e fatura menos da metade do limite do MEI por ano. Não é contribuinte da CBS e do IBS (LC 214, art. 26). Motorista e entregador de aplicativo contam só 25% do que recebem.", fontes: ["lei", "decreto13140"] },
];

export function artigoPorSlug(slug: string): Artigo | undefined {
  return ARTIGOS.find((artigo) => artigo.slug === slug);
}
