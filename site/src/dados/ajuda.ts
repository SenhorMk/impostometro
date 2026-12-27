/**
 * Central de ajuda (T63): um passo a passo curto para cada função do site, em linguagem simples.
 *
 * Para quem: (1) contadores que estão testando o site e (2) pessoas comuns que vão precisar de CNPJ
 * e nota em 2027. Cada guia diz o que a função faz, se precisa de conta e os passos com o nome exato
 * do botão que aparece na tela. Mudou um botão ou uma tela? Atualize o texto e o print aqui.
 *
 * Prints: public/ajuda/*.webp, tirados do próprio site (as telas da conta usam dados fictícios).
 * Como refazer os prints: docs/tickets/T63-central-de-ajuda.md.
 */

import { aliquotasPara } from "@/lib/aliquotas";
import { INICIO_COBRANCA } from "@/lib/calendario";

export type Imagem = { arquivo: string; alt: string; largura: number; altura: number };

export type Guia = {
  id: string;
  titulo: string;
  /** Uma frase: o que a pessoa consegue fazer com isso. */
  resumo: string;
  /** Precisa de conta? É grátis? (fase de testes, MODO_ACESSO=previa) */
  acesso: string;
  /** O mesmo, quando a cobrança estiver ligada (MODO_ACESSO=assinatura). Sem ele, vale `acesso`. */
  acessoAssinatura?: string;
  /** Tempo aproximado para fazer, mostrado no cartão. */
  tempo: string;
  /** Precisa de conta? */
  conta: boolean;
  publico: "todos" | "contador" | "pessoa";
  passos: string[];
  dicas?: string[];
  imagens: Imagem[];
  /** Onde fica a função no site. */
  ir: { href: string; rotulo: string };
};

function porcento(n: number): string {
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

const img = (arquivo: string, alt: string, largura: number, altura: number): Imagem => ({ arquivo: `/ajuda/${arquivo}.webp`, alt, largura, altura });

export const GUIAS: Guia[] = [
  {
    id: "simular",
    titulo: "Simular o imposto de uma venda",
    resumo: "Diga o que vende, o valor e a cidade, e veja quanto de CBS e IBS a venda paga em 2027, com a conta inteira.",
    acesso: "Grátis e sem cadastro.",
    tempo: "1 minuto",
    conta: false,
    publico: "todos",
    passos: [
      "Na página inicial, no quadro “Simulação de CBS e IBS”, escreva o que você vende no campo “O que você vende?” (por exemplo: pizzaria, corte de cabelo, roupas).",
      "Escolha uma das opções da lista. Se não achar, toque em “Sei o código NCM ou NBS” e digite o código do produto (NCM) ou do serviço (NBS).",
      "Digite o valor da venda e escolha o estado e a cidade de onde a venda acontece.",
      "Toque em “Calcular meu imposto de 2027”. O resultado mostra o total e a separação entre CBS (federal) e IBS (estado e município).",
      "Toque em “Como chegamos nesse número” para ver a alíquota usada, a redução do seu setor com o artigo da lei e a memória de cálculo oficial da Receita.",
    ],
    dicas: [
      "Quando a lei prevê tratamento especial para o código escolhido, aparece o campo “Tratamento tributário”. Escolha um deles só se a sua venda se encaixa; na dúvida, deixe “Tributação integral” e confirme com o contador.",
      "Com login, cada simulação fica guardada no seu histórico.",
      "A busca entende singular e plural e corrige um erro de digitação. Se aparecer “Parecidos nas tabelas oficiais”, confira se a descrição é mesmo o que você vende.",
      "Digitou o CNAE da empresa? A busca é pelo que você vende (produto ou serviço), não pela atividade da empresa: escreva em palavras, como “consultoria” ou “roupas”.",
      "Depois do resultado, “Calcular minhas notas” leva para a importação dos XML do mês.",
    ],
    imagens: [
      img("simular-1-busca", "Campo “O que você vende?” com a palavra roupa digitada e a lista de opções aberta", 648, 862),
      img("simular-3-resultado", "Resultado de uma venda de R$ 1.000,00: R$ 105,00 de CBS e IBS, separado em CBS federal, IBS estadual e IBS municipal", 648, 1588),
      img("simular-4-conta", "“Como chegamos nesse número” aberto: valor, alíquota, redução, CBS, IBS, total e memória de cálculo oficial", 648, 1700),
    ],
    ir: { href: "/#calculadora", rotulo: "Abrir a calculadora" },
  },
  {
    id: "ia",
    titulo: "Usar no ChatGPT ou no Claude",
    resumo: "Ligue o Calcula Reforma no seu assistente de IA e pergunte o imposto em conversa. A conta continua sendo da calculadora oficial.",
    acesso: "Grátis, sem cadastro e sem senha. O conector só faz consultas e não recebe dados seus.",
    tempo: "2 minutos",
    conta: false,
    publico: "todos",
    passos: [
      "Abra a página “Usar com IA” (no menu do site) e toque em “Copiar” para copiar o endereço do conector.",
      "No Claude: vá em Customize, Connectors, “+ Add”, “Add custom connector”, cole o endereço, deixe “No sign-in” e toque em “Add”. Numa conversa nova, toque em “+”, “Connectors” e ligue o Calcula Reforma.",
      "No ChatGPT (pelo computador): vá em Plugins (ou Apps), toque em “+”, escolha adicionar um servidor MCP, cole o endereço, escolha “sem autenticação” e crie. Numa conversa nova, digite @ e escolha Calcula Reforma.",
      "Pergunte do seu jeito, por exemplo: “Quanto pago de CBS e IBS numa venda de R$ 1.000 na minha pizzaria em São Paulo em 2027?”.",
      "Confira na resposta a alíquota, a redução, o artigo da lei e a versão da calculadora. Se faltar a cidade ou o que você vende, o assistente pergunta.",
    ],
    dicas: [
      "No plano grátis do Claude dá para ter 1 conector personalizado. No ChatGPT, os conectores personalizados ficam nos planos pagos; nas contas de empresa, quem adiciona é o administrador.",
      "Os números vêm da calculadora, não da IA. Se a resposta trouxer um valor sem dizer que veio do Calcula Reforma, peça para o assistente usar o conector.",
      "Tem conta? Use o conector com login (endereço terminado em /api/mcp/conta, escolhendo OAuth no lugar de “sem login”): o assistente abre o site, você entra e clica em Autorizar. Aí dá para perguntar sobre as suas notas, o mês e as pendências, e conferir se o imposto destacado na nota bate com o calculado. Quando ele quiser guardar notas ou apagar um cálculo, o pedido aparece em Minha conta → Pendências e aprovações e só acontece se você aprovar. Você escolhe o que ele vê em Minha conta → Acesso e segurança → Assistentes de IA, e desconecta quando quiser.",
      "Para programadores: as mesmas consultas estão numa API pública, com documentação OpenAPI, exemplos e chaves grátis em “Para desenvolvedores” (/desenvolvedores). As chaves ficam em Minha conta → API e integrações.",
    ],
    imagens: [],
    ir: { href: "/ia", rotulo: "Abrir a página do conector" },
  },
  {
    id: "foto",
    titulo: "Preencher a simulação pela foto da nota",
    resumo: "Tire uma foto da nota (DANFE ou cupom) e o site preenche o produto, o valor e o estado para você conferir.",
    acesso: "Grátis e sem cadastro. A foto é lida no seu aparelho e não é enviada nem guardada.",
    tempo: "1 minuto",
    conta: false,
    publico: "pessoa",
    passos: [
      "No quadro da simulação, toque em “Tem a nota em mãos? Preencha pela foto”.",
      "Toque em “Tirar ou escolher a foto”. Fotografe a nota reta, inteira e com boa luz.",
      "Confira cada campo com a nota: o produto (NCM), o valor e o estado. A foto pode trocar um número; corrija se precisar.",
      "Se a nota tem mais de um produto, escolha em “Qual produto simular?”.",
      "Marque “Conferi o produto e o valor com a nota” e toque em “Usar na simulação”. Depois é só calcular.",
    ],
    dicas: [
      "No DANFE (folha A4), fotografe de perto o quadro “Dados do produto”: é ali que está o NCM.",
      "Cupom de mercado não traz NCM. Dele o site lê só o valor e o estado, e você escolhe o produto na busca.",
      "Tem o arquivo XML da nota? A importação (abaixo) é mais precisa que a foto.",
    ],
    imagens: [
      img("foto-1-abrir", "Quadro “Preencher pela foto da nota” com o botão “Tirar ou escolher a foto”", 648, 560),
      img("foto-2-conferir", "Tela de conferência da foto: a nota, o produto escolhido, o valor e a caixa “Conferi o produto e o valor com a nota”", 720, 1824),
    ],
    ir: { href: "/#calculadora", rotulo: "Abrir a calculadora" },
  },
  {
    id: "cnpj",
    titulo: "Fazer o teste “Preciso de CNPJ em 2027?”",
    resumo: "Para autônomo, motorista de aplicativo, quem aluga ou vende imóveis e produtor rural: descubra em 1 minuto se a reforma obriga você a ter CNPJ e emitir nota.",
    acesso: "Grátis e sem cadastro. As respostas ficam só no seu aparelho.",
    tempo: "1 minuto",
    conta: false,
    publico: "pessoa",
    passos: [
      "No topo do site (no celular, em “Menu”), toque em “Ferramentas” e depois em “Preciso de CNPJ?”. O teste aparece logo no topo da página.",
      "Em “Como você ganha dinheiro?”, escolha a opção que mais parece com você.",
      "Responda as perguntas que aparecem (por exemplo, quanto você recebe por ano). Use valores aproximados.",
      "Toque em “Ver a resposta”. A resposta diz o que fazer agora e em que artigo da lei ela se apoia.",
    ],
    dicas: ["O teste é uma orientação. Antes de abrir o CNPJ, confirme com um contador."],
    imagens: [img("cnpj-1-teste", "Teste “Preciso de CNPJ em 2027?” com as opções de como a pessoa ganha dinheiro", 716, 1934)],
    ir: { href: "/ferramentas/preciso-de-cnpj", rotulo: "Fazer o teste" },
  },
  {
    id: "importar",
    titulo: "Importar as notas do mês (XML ou .zip)",
    resumo: "Envie os XMLs das notas de venda e veja a CBS e o IBS de cada item e o total do período.",
    acesso: "Sem conta, até 20 notas por vez para experimentar. Com a conta grátis, o mês inteiro (até 500 notas por vez), guardado no seu histórico. Na fase de testes nada é cobrado.",
    acessoAssinatura: "Para assinantes: o mês inteiro (até 500 notas por vez), guardado na sua conta.",
    tempo: "3 minutos",
    conta: false,
    publico: "contador",
    passos: [
      "Abra “Importar notas”. Antes de enviar, leia o quadro “o que esta importação cobre”.",
      "Toque em “Escolher arquivos” e selecione os XMLs das notas, ou um .zip com todos eles. Vale NF-e, NFC-e e NFS-e do padrão nacional.",
      "Confira o resumo: quantas notas entram na análise, quantas ficaram fora da soma e por quê (repetida, cancelada, de outra empresa). Se o arquivo tiver notas de mais de uma empresa, escolha em “Empresa que emitiu”.",
      "Se as notas ainda não trazem a classificação da reforma (cClassTrib), confira a sugestão de cada produto, marque “Conferi e confirmo as classificações acima” e toque em “Calcular”.",
      "Veja o total do período e abra cada nota para ver item a item, com a memória de cálculo oficial.",
      "Com login, o resultado é guardado sozinho no histórico (não precisa clicar em nada): aparece o aviso “Guardado no histórico de …”, com o link para abrir a importação no histórico. Para o próximo mês, toque em “+ Nova importação”.",
    ],
    dicas: [
      "As últimas importações aparecem em “Suas importações guardadas”, no começo da página. Para voltar à conta, use a faixa “← Voltar para …” logo abaixo do cabeçalho.",
      "O arquivo é lido no seu navegador e não é enviado para nós. Nome, CPF e endereço do cliente são ignorados.",
      "Onde achar os XMLs: no sistema emissor ou de vendas (exportar XML do mês), com o contador, ou, para a nota de serviço do padrão nacional, no Emissor Nacional em nfse.gov.br.",
      "Por enquanto a importação cobre empresas do regime regular (lucro real ou presumido). Simples Nacional e MEI ainda não: veja as perguntas frequentes.",
    ],
    imagens: [
      img("importar-1-escolher", "Quadro “Escolha os XMLs das suas notas” com o botão “Escolher arquivos”", 716, 724),
      img("importar-2-resumo", "Resumo depois de enviar: 5 notas entram na análise, 4 ficaram fora da soma, empresa que emitiu e aviso de cobertura parcial", 716, 1698),
      img("importar-3-classificacao", "Passo “Confira a classificação dos produtos e serviços” com a sugestão e a caixa de confirmação", 716, 1264),
      img("importar-4-resultado", "Resultado da importação: total de CBS e IBS do período, o item que ficou fora da soma e as alíquotas e versões usadas", 716, 1180),
    ],
    ir: { href: "/importar", rotulo: "Importar notas" },
  },
  {
    id: "relatorio",
    titulo: "Mandar o relatório para o contador",
    resumo: "Depois de importar, baixe um PDF com o resumo do período e uma planilha com todos os itens, para conferir ou mandar ao contador.",
    acesso: "Junto com a importação de notas.",
    tempo: "1 minuto",
    conta: false,
    publico: "todos",
    passos: [
      "Importe as notas do período (guia acima).",
      "No quadro “Relatório para o contador”, toque em “Relatório em PDF”. Na janela de impressão, escolha “Salvar como PDF”.",
      "Para a planilha com todos os itens e a memória de cálculo, toque em “Planilha (.csv para Excel)”.",
      "Mande os arquivos por e-mail ou WhatsApp, como preferir. Eles são montados no seu aparelho: não ficam guardados conosco nem viram link público.",
    ],
    dicas: [
      "No painel do mês e no histórico também há botões para baixar planilhas (do mês e do histórico inteiro).",
      "O relatório traz as premissas, as versões da calculadora e da tabela de alíquotas e o que ficou de fora, para o contador conferir.",
    ],
    imagens: [img("relatorio-1-botoes", "Quadro “Relatório para o contador” com os botões “Relatório em PDF” e “Planilha (.csv para Excel)”", 716, 576)],
    ir: { href: "/importar", rotulo: "Importar notas" },
  },
  {
    id: "conta",
    titulo: "Criar a conta e entrar",
    resumo: "A conta guarda o histórico, as empresas e o painel do mês, e libera a importação do mês inteiro. Simular não precisa de conta.",
    acesso: "Grátis. Na fase de testes, quem tem conta usa todas as funções sem pagar.",
    acessoAssinatura: "Grátis.",
    tempo: "2 minutos",
    conta: false,
    publico: "todos",
    passos: [
      "Toque em “Entrar”, no alto da página.",
      "Para criar a conta, toque em “Criar conta”, digite seu e-mail e uma senha. Se preferir, use “Prefiro entrar sem senha, com um link no e-mail” ou o botão do Google, quando aparecer.",
      "Abra o e-mail que mandamos e clique no link ou digite o código de acesso. Na primeira vez, leia e aceite os termos.",
      "Pronto: em “Minha conta” você vê a visão geral, o painel do mês, as empresas, o histórico, a segurança e a privacidade.",
    ],
    dicas: ["Esqueceu a senha? Na tela de entrar, toque em “Esqueci minha senha (ou ainda não tenho uma)”. Serve também para quem criou a conta pelo link do e-mail ou pelo Google e quer ter uma senha."],
    imagens: [
      img("conta-1-entrar", "Tela de entrar com as abas “Já tenho conta” e “Criar conta”, e-mail, senha e “Esqueci minha senha”", 720, 1108),
    ],
    ir: { href: "/entrar", rotulo: "Entrar ou criar conta" },
  },
  {
    id: "empresas",
    titulo: "Cadastrar várias empresas (para o contador)",
    resumo: "Cadastre cada cliente como uma empresa e troque entre elas num clique. Cada uma tem o próprio histórico e os próprios relatórios.",
    acesso: "Com a conta grátis (fase de testes).",
    acessoAssinatura: "Com conta de assinante.",
    tempo: "2 minutos",
    conta: true,
    publico: "contador",
    passos: [
      "Em “Minha conta”, abra “Empresas”.",
      "Toque em “+ Cadastrar outra empresa” e preencha o nome para reconhecer, o estado e a cidade, o regime de tributação e, se quiser, o CNPJ.",
      "Para trabalhar com outra empresa, use o seletor “Empresa em uso”, no alto da conta, ou toque em “Usar esta” na lista.",
      "Ao importar notas, se o CNPJ das notas for de outra empresa, o site avisa antes de guardar.",
    ],
    dicas: [
      "Com o CNPJ cadastrado, a importação reconhece sozinha de qual empresa são as notas.",
      "Cada conta só vê as próprias empresas. Você pode mudar ou apagar quando quiser.",
    ],
    imagens: [
      img("empresas-1-lista", "Seção Empresas com três empresas cadastradas e o botão “+ Cadastrar outra empresa”", 720, 1440),
      img("empresas-2-importar", "Importação com o campo “Guardar no histórico de” e o aviso de CNPJ diferente da empresa escolhida", 720, 1558),
    ],
    ir: { href: "/conta/empresa", rotulo: "Abrir Empresas" },
  },
  {
    id: "painel",
    titulo: "Ver o painel do mês",
    resumo: "A CBS e o IBS das notas que você importou, somados por mês: quanto deu, como mudou em relação ao mês anterior e quais produtos pesam mais.",
    acesso: "Com a conta grátis e notas importadas.",
    acessoAssinatura: "Com conta de assinante e notas importadas.",
    tempo: "1 minuto",
    conta: true,
    publico: "contador",
    passos: [
      "Importe as notas com login (o resultado fica guardado).",
      "Em “Minha conta”, abra “Painel do mês”.",
      "Escolha o mês em “Mês das vendas”. O mês é o da emissão da nota, não o dia em que você calculou.",
      "Veja os totais, o gráfico mês a mês, “De onde vem o imposto” e “O que ficou de fora”. Para levar ao contador, toque em “Baixar planilha do mês”.",
    ],
    dicas: ["Simulações de uma venda feitas à mão não entram no painel: são testes de preço, não vendas."],
    imagens: [img("painel-1-mes", "Painel do mês: total de CBS e IBS de abril de 2027, comparação com março, gráfico mês a mês e produtos que mais pesam", 1000, 1294)],
    ir: { href: "/conta/painel", rotulo: "Abrir o painel do mês" },
  },
  {
    id: "historico",
    titulo: "Usar o histórico de cálculos",
    resumo: "Cada simulação e cada importação feita com login fica guardada, separada por mês e por empresa, com a versão da calculadora usada.",
    acesso: "Com a conta grátis.",
    tempo: "1 minuto",
    conta: true,
    publico: "todos",
    passos: [
      "Em “Minha conta”, abra “Histórico de cálculos”.",
      "Escolha a empresa no campo “Empresa” ou deixe “Todas as empresas”.",
      "Em cada cálculo: “Reabrir” mostra o resultado completo de novo, “Anotar” guarda um lembrete seu e “Apagar” remove.",
      "Para mandar tudo ao contador, toque em “Baixar o histórico em planilha (para o contador)”.",
    ],
    dicas: ["Dá para comparar dois cálculos do mesmo período, por exemplo antes e depois de corrigir uma classificação."],
    imagens: [img("historico-1-lista", "Histórico de cálculos separado por mês, com os botões Reabrir, Apagar e Anotar", 720, 1828)],
    ir: { href: "/conta/historico", rotulo: "Abrir o histórico" },
  },
  {
    id: "privacidade",
    titulo: "Baixar seus dados ou apagar a conta",
    resumo: "Você controla o que guardamos: baixe uma cópia de tudo, limpe este navegador ou apague a conta, sozinho.",
    acesso: "Com a conta grátis.",
    tempo: "1 minuto",
    conta: true,
    publico: "todos",
    passos: [
      "Em “Minha conta”, abra “Privacidade e dados”.",
      "Para receber uma cópia de tudo o que a conta guarda, toque em “Baixar meus dados”. O arquivo vai para a pasta de downloads.",
      "Para apagar, abra “Apagar minha conta” no fim da página e siga o aviso. A conta, as empresas e o histórico são apagados de uma vez (e a assinatura, se houver, é cancelada antes).",
    ],
    dicas: ["Os detalhes de cada dado, por que guardamos e por quanto tempo estão na política de privacidade."],
    imagens: [img("privacidade-1-dados", "Seção Privacidade e dados com os termos aceitos, “Baixar meus dados”, “Limpar este navegador” e “Apagar minha conta”", 720, 2548)],
    ir: { href: "/conta/privacidade", rotulo: "Abrir Privacidade e dados" },
  },
];

export type Pergunta = { id: string; pergunta: string; resposta: string[]; link?: { href: string; rotulo: string } };

/** A alíquota de 2027 vem da tabela versionada (aliquotas.json): a resposta nunca fica com número velho. */
const PERIODO_2027 = aliquotasPara(INICIO_COBRANCA);

/** `fase`: fase de testes (MODO_ACESSO=previa), quando nada é cobrado. */
export function perguntas(fase: boolean): Pergunta[] {
  return [
  {
    id: "ferramentas",
    pergunta: "Onde ficam todas as ferramentas do site?",
    resposta: [
      "Em “Ferramentas”, no topo de qualquer página (no celular, toque em “Menu”). Lá estão a calculadora, o 2026 x 2027, o crédito do estoque, o teste do CNPJ, o checklist por regime e as funções da conta, como importar notas e o painel do mês.",
      "Com a conta aberta, as mesmas ferramentas aparecem em Minha conta, na Visão geral e na seção “Ferramentas”.",
    ],
    link: { href: "/ferramentas", rotulo: "Ver todas as ferramentas" },
  },
  {
    id: "quanto-custa",
    pergunta: "Quanto custa?",
    resposta: fase
      ? [
          "Nada. Simular uma venda é grátis, sem cadastro e sem limite. Sem conta, dá para importar até 20 notas por vez para experimentar. Com a conta grátis, você importa o mês inteiro e usa histórico, painel, relatório e várias empresas.",
          "O site está em fase de testes: nada é cobrado, e nada será cobrado sem você escolher assinar.",
        ]
      : [
          "Simular uma venda é grátis, sem cadastro e sem limite. A importação das notas do mês, o painel, o relatório e as várias empresas fazem parte da assinatura. Para ver como fica antes de assinar, abra a demonstração com um mês de notas fictícias.",
        ],
    link: fase ? { href: "/entrar", rotulo: "Criar a conta grátis" } : { href: "/#planos", rotulo: "Ver os planos" },
  },
  {
    id: "chatgpt-claude",
    pergunta: "Dá para usar no ChatGPT ou no Claude?",
    resposta: [
      "Sim. Copie o endereço do conector na página “Usar com IA” e adicione nos conectores do ChatGPT ou do Claude. Depois é só perguntar em conversa. A conta é feita pela mesma calculadora do site; a IA só explica o resultado. É grátis e não pede cadastro.",
    ],
    link: { href: "/ia", rotulo: "Ver como conectar" },
  },
  {
    id: "oficial",
    pergunta: "O resultado é oficial?",
    resposta: [
      "Os números vêm da calculadora que a Receita Federal publicou como código aberto, traduzida para rodar no site e conferida em 1.519 casos com resposta idêntica à oficial. Mas o resultado é uma simulação: não é a apuração do mês, não substitui a nota fiscal e não substitui o contador. Este site não é do governo.",
    ],
  },
  {
    id: "cbs-ibs",
    pergunta: "O que são CBS e IBS?",
    resposta: [
      "São os dois impostos novos sobre o consumo. A CBS é federal e substitui PIS e Cofins a partir de 2027. O IBS é de estados e municípios e substitui ICMS e ISS aos poucos, até 2033. Os dois são não cumulativos: o imposto pago nas compras pode virar crédito, quando a lei admite.",
    ],
    link: { href: "/artigos/o-que-e-cbs", rotulo: "O que é CBS, em linguagem simples" },
  },
  {
    id: "quanto-vou-pagar",
    pergunta: "Quanto vou pagar de imposto em 2027?",
    resposta: [
      "Para uma venda, a simulação mostra na hora: escreva o que você vende, o valor e a cidade. Para o mês inteiro, importe as notas de venda. O que a empresa recolhe de fato também depende dos créditos das compras, de ajustes e do regime; essa conta final é feita com o contador.",
    ],
    link: { href: "/artigos/quanto-vou-pagar-em-2027", rotulo: "Quanto vou pagar de CBS e IBS em 2027?" },
  },
  {
    id: "cnpj-2027",
    pergunta: "Preciso abrir CNPJ em 2027?",
    resposta: [
      "Nem todo mundo. Precisa a pessoa física que passa a ser contribuinte da CBS e do IBS, como o autônomo que recebe R$ 40,5 mil ou mais por ano, e alguns casos de aluguel e venda de imóveis. Esse CNPJ é só cadastral: você continua pessoa física. O teste de 1 minuto diz o seu caso e em que artigo da lei a resposta se apoia.",
    ],
    link: { href: "/ferramentas/preciso-de-cnpj", rotulo: "Fazer o teste “Preciso de CNPJ em 2027?”" },
  },
  {
    id: "quando-comeca",
    pergunta: "Quando a reforma começa e até quando vai a mudança?",
    resposta: [
      "2026 foi o ano de teste. Em 2027 a CBS substitui PIS e Cofins e o IBS começa com 0,1%. De 2029 a 2032 o IBS cresce enquanto ICMS e ISS diminuem, e em 2033 o novo modelo vale por inteiro. A calculadora do site usa as alíquotas de 2027.",
    ],
    link: { href: "/artigos/linha-do-tempo-2026-a-2033", rotulo: "Linha do tempo de 2026 a 2033" },
  },
  {
    id: "split-payment",
    pergunta: "O que é o split payment e quando começa?",
    resposta: [
      "É o imposto separado na hora do pagamento: quem processa o Pix, o cartão ou o boleto separa a CBS e o IBS e manda direto para o governo, e você recebe o restante. O imposto não aumenta; muda o momento em que ele sai do seu caixa.",
      "Segundo a Receita, em 2027 ele começa aos poucos e como opção nas vendas entre empresas. A obrigatoriedade está prevista para 2028, mas essa data ainda não está em norma.",
    ],
    link: { href: "/artigos/split-payment", rotulo: "Split payment: como funciona e quando começa" },
  },
  {
    id: "simples-caixa",
    pergunta: "Sou do Simples. O imposto passa a contar quando emito a nota?",
    resposta: [
      "Sim, em regra, a partir de 2027 (Resolução CGSN nº 196/2026): a receita conta na emissão da nota, não no recebimento. Numa venda parcelada, o valor inteiro entra no mês da nota. Quem usava o regime de caixa inclui na apuração de dezembro de 2026 o que ainda não recebeu de vendas feitas até 31/12/2026.",
    ],
    link: { href: "/artigos/simples-nacional-imposto-na-emissao-da-nota", rotulo: "Simples em 2027: o fim do regime de caixa" },
  },
  {
    id: "aluguel-temporada",
    pergunta: "Alugo imóvel ou faço Airbnb. Vou pagar CBS e IBS?",
    resposta: [
      "Só se passar dos limites: no ano anterior, mais de 3 imóveis alugados e mais de R$ 240 mil recebidos, ou mais de R$ 288 mil no próprio ano (valores corrigidos pelo IPCA). Abaixo disso, continua só o Imposto de Renda. Aluguel por temporada (até 90 dias) conta no limite e segue as regras de hotelaria, com redução de 40%.",
    ],
    link: { href: "/artigos/aluguel-por-temporada-2027", rotulo: "Aluguel por temporada em 2027: quem paga e quanto" },
  },
  {
    id: "cib",
    pergunta: "O que é o CIB, o “CPF do imóvel”? Preciso fazer algo?",
    resposta: [
      "É um código único para cada imóvel do país. Nas capitais já vale em 2026; nos demais municípios, a partir de janeiro de 2027. Quem gera o código é a prefeitura. Na maioria dos casos, o dono só precisa manter o cadastro do imóvel atualizado na prefeitura.",
    ],
    link: { href: "/artigos/cib-cpf-do-imovel", rotulo: "CIB, o “CPF do imóvel”" },
  },
  {
    id: "credito",
    pergunta: "O imposto das minhas compras vira crédito e é descontado?",
    resposta: [
      "Pode ser: o imposto pago nas compras vira crédito quando a lei admite, e o crédito vale por 5 anos. Mas esta calculadora ainda não desconta créditos de compras nem fecha a apuração do mês: ela mostra o imposto das vendas. Leve as simulações e as notas de compra ao contador.",
    ],
    link: { href: "/artigos/credito-de-cbs-e-ibs", rotulo: "Crédito de CBS e IBS: o que é e quanto tempo vale" },
  },
  {
    id: "credito-fornecedor",
    pergunta: "Em 2027, faz diferença comprar de fornecedor do Simples?",
    resposta: [
      "Pode fazer, se a sua empresa é do regime regular. Com fornecedor do regime regular em dia, o crédito é a CBS e o IBS da nota, inteiros. Com fornecedor do Simples que paga tudo no DAS, o crédito é só o valor recolhido por ele nesse regime, que costuma ser menor. Sem nota válida ou com o imposto da compra em aberto, o crédito pode não vir (LC 214/2025, art. 47).",
      "Na cotação, compare o custo depois do crédito, não só o preço, e pergunte aos fornecedores se vão recolher CBS e IBS por fora do DAS. Se você é o fornecedor do Simples, avalie essa opção com o seu contador.",
    ],
    link: { href: "/artigos/credito-depende-do-fornecedor-2027", rotulo: "Em 2027, o crédito depende do fornecedor" },
  },
  {
    id: "comparar-2026-2027",
    pergunta: "Vou pagar mais imposto em 2027 do que em 2026?",
    resposta: [
      "Depende do regime, do que você vende, das compras e de quem é o cliente. A ferramenta \"2026 x 2027\" compara o PIS/Cofins de hoje com a CBS e o IBS de 2027 para um mês seu: a parte de 2027 sai da calculadora oficial e a de 2026 é conta da lei, feita pelo site.",
      "Serviço vendido para pessoa física no lucro presumido costuma sentir mais, porque o maior custo é salário, que não dá crédito.",
    ],
    link: { href: "/ferramentas/comparar-2026-e-2027", rotulo: "Comparar 2026 e 2027" },
  },
  {
    id: "credito-estoque",
    pergunta: "Meu estoque de 31/12/2026 vira crédito de CBS?",
    resposta: [
      "Se a empresa estava no PIS/Cofins cumulativo (em geral, o lucro presumido), sim: 9,25% do estoque elegível vira crédito de CBS, usado em 12 parcelas. Conte o estoque em 31/12/2026 e informe o crédito até 30/06/2027. O guia tem a conta e a lista do que não entra.",
    ],
    link: { href: "/ferramentas/credito-do-estoque", rotulo: "Calcular o crédito do estoque" },
  },
  {
    id: "pix-taxado",
    pergunta: "O Pix vai ser taxado em 2027?",
    resposta: [
      "Não. Não existe imposto sobre o Pix. O que muda em 2027 é para quem vende ou presta serviço por conta própria acima do limite do nanoempreendedor: essa pessoa pode precisar de CNPJ e nota fiscal, seja qual for a forma de receber.",
    ],
    link: { href: "/artigos/pix-vai-ser-taxado-em-2027", rotulo: "Pix vai ser taxado em 2027?" },
  },
  {
    id: "mei-2027",
    pergunta: "O que muda para o MEI em 2027?",
    resposta: [
      "A guia continua fixa. O teto deve subir para R$ 110 mil (depende do Orçamento de 2027), o MEI pode ter até 2 empregados e pode usar a declaração anual como documento fiscal nas vendas para pessoa física. Cliente empresa não toma crédito de CBS da compra feita de MEI.",
    ],
    link: { href: "/artigos/mei-em-2027", rotulo: "MEI em 2027" },
  },
  {
    id: "simples-mei",
    pergunta: "Sou MEI ou do Simples Nacional. Serve para mim?",
    resposta: [
      "A simulação mostra a CBS e o IBS pelo regime regular (lucro real ou presumido). No Simples e no MEI, esses tributos continuam, em regra, dentro do DAS, e a calculadora oficial do Simples ainda só cobre a primeira faixa. Por isso a importação de notas ainda não atende Simples e MEI.",
      "Para quem está no Simples, a simulação ajuda a entender os números e a conversa com o contador sobre ficar no Simples ou recolher CBS e IBS por fora (o “Simples híbrido”).",
    ],
    link: { href: "/artigos/reforma-no-simples-nacional", rotulo: "O que a reforma muda no Simples Nacional" },
  },
  {
    id: "aliquota",
    pergunta: PERIODO_2027
      ? `Por que a alíquota da CBS está em ${porcento(PERIODO_2027.cbs)} e a do IBS é tão baixa?`
      : "De onde vem a alíquota da CBS e do IBS?",
    resposta: PERIODO_2027
      ? [
          PERIODO_2027.explicacao.cbs,
          PERIODO_2027.explicacao.ibs,
          "Em cada resultado, “Como chegamos nesse número” mostra a alíquota usada, a fonte e a versão da tabela.",
        ]
      : ["Em cada resultado, “Como chegamos nesse número” mostra a alíquota usada, a fonte e a versão da tabela."],
  },
  {
    id: "nao-calculado",
    pergunta: "Por que um item aparece como “não calculado”?",
    resposta: [
      "Quando a calculadora oficial não consegue calcular um item (por exemplo, a nota não traz o NCM), o site não inventa número: mostra “não calculado” com o motivo, e o item fica fora da soma.",
    ],
  },
  {
    id: "imposto-seletivo",
    pergunta: "Vendo bebida, cigarro ou carro. O site calcula?",
    resposta: [
      "Esses produtos têm Imposto Seletivo a partir de 1º de março de 2027, data adiada pelo STF (até lá continua o IPI). Se você revende (comprou pronto), o site calcula a CBS e o IBS normalmente: na simulação, escolha “Eu revendo”; na importação de XML, os itens com CFOP de revenda (como 5102 e 5405) são calculados sozinhos.",
      "Se você fabrica, extrai ou importa, o item aparece como “não calculado”: o Imposto Seletivo entra na base da CBS e do IBS, e a Receita ainda não colocou as alíquotas dele na calculadora oficial.",
    ],
    link: { href: "/imposto-seletivo", rotulo: "Ver a lista oficial de produtos com Imposto Seletivo" },
  },
  {
    id: "classificacao",
    pergunta: "O que é a classificação (cClassTrib) que o site pede para conferir?",
    resposta: [
      "É o código da reforma que diz se o produto ou serviço paga a alíquota cheia, tem redução (por exemplo, 60% na saúde e na educação) ou isenção. A maioria é “Tributação integral (000001)”, e por isso essa é a sugestão. Se um produto tem tratamento especial na lei, escolha o certo antes de confirmar; a escolha errada muda o imposto. Na dúvida, pergunte ao contador.",
    ],
    link: { href: "/artigos/o-que-e-cclasstrib", rotulo: "O que é cClassTrib e por que ele importa" },
  },
  {
    id: "codigo",
    pergunta: "Não sei o NCM nem o NBS do que vendo. E agora?",
    resposta: [
      "Escreva com suas palavras no campo “O que você vende?”: o site procura no dicionário de atividades e nas tabelas oficiais da Receita. O NCM de um produto também aparece na nota de compra (DANFE), no quadro “Dados do produto”.",
    ],
  },
  {
    id: "meus-dados",
    pergunta: "Vocês recebem as minhas notas e os dados dos meus clientes?",
    resposta: [
      "Não. O XML e a foto da nota são lidos no seu navegador. Para a conta usamos só código do produto, valor, quantidade, classificação, data e cidade de cada item; nome, CPF e endereço do cliente são ignorados. Com login, o resultado fica no seu histórico e você pode apagar quando quiser.",
    ],
    link: { href: "/privacidade", rotulo: "Política de privacidade" },
  },
  {
    id: "senha",
    pergunta: "Esqueci a senha ou o link do e-mail não funcionou.",
    resposta: [
      "Na tela de entrar, toque em “Esqueci minha senha (ou ainda não tenho uma)”: mandamos um link e um código para criar uma senha nova. Se o link do e-mail abrir com erro, peça um novo na mesma tela. Confira também a caixa de spam.",
    ],
    link: { href: "/entrar", rotulo: "Ir para a tela de entrar" },
  },
  {
    id: "valor-estranho",
    pergunta: "Achei um valor estranho. O que faço?",
    resposta: [
      "Abra “Como chegamos nesse número” e confira a alíquota, a redução e a classificação usadas. Se ainda parecer errado, conte pra gente (veja logo abaixo como mandar). Ajuda muito mandar o código do produto, a classificação, o valor e a cidade; não mande XML, CPF nem dados de clientes.",
    ],
  },
];
}

export function guiaPorId(id: string): Guia | undefined {
  return GUIAS.find((g) => g.id === id);
}

/** Pesquisas prontas embaixo da busca: um toque preenche a caixa. São as dúvidas que mais aparecem. */
export const PESQUISAS_PRONTAS = [
  "Quanto vou pagar em 2027",
  "Preciso de CNPJ",
  "O que é CBS e IBS",
  "Sou MEI ou Simples",
  "Alíquota da CBS",
  "Importar XML",
  "Relatório para o contador",
  "Crédito das compras",
  "Fornecedor do Simples",
  "Quando começa a reforma",
  "Split payment",
  "Aluguel e Airbnb",
  "Usar no ChatGPT ou Claude",
  "Esqueci a senha",
];
