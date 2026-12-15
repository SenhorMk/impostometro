/**
 * LGPD (T40 e T41): o inventário dos dados pessoais que o site trata, num lugar só.
 *
 * A página /privacidade, o arquivo "Baixar meus dados" e o registro das operações
 * (docs/lgpd.md) leem daqui, para os três nunca dizerem coisas diferentes.
 * Mudou um fluxo de dados (tabela nova, serviço novo, prazo novo)? Mude aqui, em
 * docs/lgpd.md e suba VERSAO_TERMOS em contas.ts (quem tem conta aceita de novo).
 *
 * Só funções puras e constantes (testadas em privacidade.test.ts).
 */

/** Por que a LGPD permite tratar o dado (art. 7º da Lei 13.709/2018). */
export type BaseLegal = "consentimento" | "contrato" | "obrigacao-legal" | "legitimo-interesse" | "exercicio-direitos";

export const BASES_LEGAIS: Record<BaseLegal, string> = {
  consentimento: "Seu consentimento, que você pode retirar a qualquer momento (art. 7º, I e art. 8º, § 5º)",
  contrato: "Execução do contrato que você aceita ao criar a conta (art. 7º, V)",
  "obrigacao-legal": "Cumprimento de obrigação legal (art. 7º, II)",
  "legitimo-interesse": "Legítimo interesse, com o mínimo de dados (art. 7º, IX e art. 10)",
  "exercicio-direitos": "Exercício regular de direitos, inclusive em processo (art. 7º, VI)",
};

export type Tratamento = {
  id: string;
  /** o que é, em linguagem simples */
  nome: string;
  dados: string;
  finalidade: string;
  base: BaseLegal;
  /** quanto tempo fica guardado */
  retencao: string;
  /** onde fica e quem trata por nós (operadores) */
  onde: string;
  /** só existe para quem tem conta */
  conta: boolean;
};

/** Prazo de inatividade para apagar a conta sozinha (T42). Igual ao SQL 20261128120000_lgpd.sql. */
export const MESES_INATIVIDADE = 24;

/** Nomes das chaves que o site grava no navegador (localStorage). A lista explicada está em CHAVES_NAVEGADOR. */
export const CHAVES_LOCAIS = {
  aceite: "termos-aceitos",
  local: "calc:local",
  /** + CNPJ/CPF da empresa: classificações confirmadas por ela (T35) */
  classificacoes: "calcula-reforma:classificacoes:",
  /** T62: empresa escolhida na troca rápida ({ conta, id e apelido da empresa }) */
  empresaAtiva: "calcula-reforma:empresa-ativa",
} as const;

/** Das chaves que existem no navegador, quais entram no "Baixar meus dados". */
export function chavesParaExportar(existentes: string[]): string[] {
  return existentes.filter(
    (c) => c === CHAVES_LOCAIS.aceite || c === CHAVES_LOCAIS.local || c === CHAVES_LOCAIS.empresaAtiva || c.startsWith(CHAVES_LOCAIS.classificacoes),
  );
}

/** Ao apagar a conta: o aceite, a empresa ativa e as classificações saem também do navegador. Estado e cidade ficam (não são da conta). */
export function chavesParaApagar(existentes: string[]): string[] {
  return existentes.filter((c) => c === CHAVES_LOCAIS.aceite || c === CHAVES_LOCAIS.empresaAtiva || c.startsWith(CHAVES_LOCAIS.classificacoes));
}

export const TRATAMENTOS: Tratamento[] = [
  {
    id: "simulacao",
    nome: "Simulação grátis",
    dados: "Atividade, valor e cidade da venda. Nenhum nome, e-mail, CPF ou CNPJ.",
    finalidade: "Fazer a conta da CBS e do IBS.",
    base: "legitimo-interesse",
    retencao: "Não é guardada. Estado e cidade ficam só no seu navegador, para a próxima simulação.",
    onde: "Servidor do site na Vercel, em São Paulo.",
    conta: false,
  },
  {
    id: "foto-nota",
    nome: "Foto da nota para preencher a simulação",
    dados:
      "A foto do DANFE ou do cupom que você escolher. Ela pode mostrar CNPJ, CPF, nomes e endereços de quem vendeu e de quem comprou. A foto e o texto lido dela ficam só no seu aparelho: não são enviados para nós. Só o código NCM dos produtos achados vai ao servidor, para conferir na tabela oficial.",
    finalidade: "Ler a chave de acesso, o valor e o NCM para preencher os campos da simulação, que você confere antes de calcular.",
    base: "legitimo-interesse",
    retencao: "Não é guardada. A imagem some da memória do navegador ao terminar a leitura ou fechar a página.",
    onde: "Só no seu aparelho (leitura feita pelo navegador, com os programas de código aberto Tesseract e zxing, servidos pelo próprio site).",
    conta: false,
  },
  {
    id: "buscas",
    nome: "Buscas sem resultado",
    dados: "O termo digitado na busca, a versão da tabela e a data. Sem IP, conta ou cookie.",
    finalidade: "Melhorar o dicionário de atividades.",
    base: "legitimo-interesse",
    retencao: "30 dias, com limpeza diária automática.",
    onde: "Banco de dados no Supabase, em São Paulo.",
    conta: false,
  },
  {
    id: "funil",
    nome: "Contagem de uso",
    dados: "Só o total do dia (por exemplo, 37 simulações em 10/01). Sem IP, cookie ou identificador.",
    finalidade: "Saber em que etapa as pessoas desistem.",
    base: "legitimo-interesse",
    retencao: "Totais por dia, sem prazo, porque não identificam ninguém.",
    onde: "Banco de dados no Supabase, em São Paulo.",
    conta: false,
  },
  {
    id: "visitas",
    nome: "Medição de visitas",
    dados: "Página vista (sem o que vem depois do \"?\"), site de origem, país, tipo de aparelho, navegador e quanto tempo a página levou para carregar. Sem cookie e sem identificar a pessoa.",
    finalidade: "Saber quais páginas e quais divulgações trazem visitantes, e se o site está rápido.",
    base: "legitimo-interesse",
    retencao: "Pelo prazo do Vercel Web Analytics e do Speed Insights; o painel mostra o último mês.",
    onde: "Vercel (Web Analytics e Speed Insights).",
    conta: false,
  },
  {
    id: "acesso",
    nome: "Registros técnicos de acesso",
    dados: "Endereço IP, data, página pedida e navegador, gravados automaticamente pela hospedagem.",
    finalidade: "Segurança: limitar abusos (até 1 minuto na memória) e investigar falhas e ataques.",
    base: "legitimo-interesse",
    retencao: "Pelo prazo curto definido pela Vercel e pelo Supabase para os registros do plano usado.",
    onde: "Vercel e Supabase.",
    conta: false,
  },
  {
    id: "erros",
    nome: "Erros técnicos",
    dados: "Mensagem de erro e página. Configurado sem IP, cookies, cabeçalhos ou valores digitados.",
    finalidade: "Encontrar e corrigir falhas.",
    base: "legitimo-interesse",
    retencao: "Pelo prazo do plano do Sentry (serviço de monitoramento).",
    onde: "Sentry, fora do Brasil (só quando o monitoramento estiver ligado).",
    conta: false,
  },
  {
    id: "lista-espera",
    nome: "Lista de espera da assinatura",
    dados:
      "Só o e-mail, a data da inscrição, a data da confirmação (o clique no link do e-mail), a hora do último e-mail de confirmação, a versão do texto que você aceitou e em que parte do site estava o formulário. Para barrar robôs, o IP vira um código embaralhado que muda todo dia (o IP em si não é guardado) e o CAPTCHA da Cloudflare confere a tentativa.",
    finalidade:
      "Confirmar que o e-mail é seu (um e-mail com link, antes de entrar na lista) e depois mandar um único e-mail avisando quando a assinatura abrir. Nada de propaganda além disso, e o e-mail não é passado a ninguém.",
    base: "consentimento",
    retencao:
      "Sem confirmar o e-mail: apagado em 2 dias. Confirmado: 6 meses contados da confirmação, com limpeza diária automática (mandar o aviso não muda o prazo; inscrição vencida nunca recebe o aviso). Sair da lista apaga na hora, em /lista-espera/sair, sem precisar de conta. O código anti-robô dura no máximo 1 dia.",
    onde: "Supabase, em São Paulo. A verificação anti-robô passa pela Cloudflare (Turnstile). Os e-mails (confirmação e aviso) saem pelo Resend, fora do Brasil, que só recebe o endereço e o texto do e-mail.",
    conta: false,
  },
  {
    id: "conta",
    nome: "Conta",
    dados: "E-mail (e o e-mail novo, enquanto uma troca espera confirmação), senha (se você criar uma; guardada só embaralhada, ninguém consegue ler), data de criação e do último acesso, forma de entrar (senha, link por e-mail ou Google).",
    finalidade: "Entrar na conta, mostrar o que é seu e confirmar trocas de e-mail pelos dois endereços.",
    base: "contrato",
    retencao: `Até você apagar a conta. Contas sem nenhum acesso há ${MESES_INATIVIDADE} meses e sem assinatura ativa são apagadas sozinhas.`,
    onde: "Supabase, em São Paulo. O e-mail com o link de acesso passa pelo provedor de e-mail configurado no Supabase.",
    conta: true,
  },
  {
    id: "aceites",
    nome: "Aceite dos termos e da privacidade",
    dados: "Versão dos documentos aceita e data de cada aceite.",
    finalidade: "Provar o que foi combinado com você e quando.",
    base: "contrato",
    retencao: "Até você apagar a conta.",
    onde: "Supabase, em São Paulo.",
    conta: true,
  },
  {
    id: "atividades",
    nome: "Registro de atividades da conta",
    dados:
      "O que aconteceu na conta e quando: entradas e saídas (com tipo de aparelho, navegador e a rede sem o último número do IP, por exemplo 189.40.12.0/24), conta criada, senha e e-mail trocados, termos aceitos, empresa e histórico alterados, assinatura, importações (só quantas notas), usos por assistentes de IA (só a ferramenta) e pedidos barrados por segurança. Nunca e-mail, CPF, CNPJ, valores ou senha.",
    finalidade: "Segurança: você e nós conseguirmos ver quem fez o quê e quando, descobrir acessos estranhos e investigar abusos.",
    base: "legitimo-interesse",
    retencao: "6 meses, com limpeza diária automática. Ninguém, nem você, consegue alterar um registro. Apagar a conta apaga os registros dela.",
    onde: "Supabase, em São Paulo. Você vê os seus em Minha conta → Acesso e segurança.",
    conta: true,
  },
  {
    id: "empresa",
    nome: "Dados das empresas",
    dados:
      "De cada empresa cadastrada na conta (uma ou várias, por exemplo os clientes de um contador): um nome curto que você escolhe, estado, cidade e regime. CNPJ e razão social só se você quiser informar.",
    finalidade: "Preencher a cidade e o regime nos cálculos e separar o histórico e os relatórios de cada empresa.",
    base: "contrato",
    retencao: "Até você apagar ou mudar os dados ou a conta.",
    onde: "Supabase, em São Paulo.",
    conta: true,
  },
  {
    id: "historico",
    nome: "Histórico de cálculos",
    dados:
      "Resultado de cada cálculo feito com a conta aberta. Nas notas: data, número, cidade e produtos ou serviços (NCM ou NBS, descrição e valores). Nome, CPF/CNPJ e endereço do cliente final são descartados no seu navegador antes de qualquer envio. Na nota de serviço (NFS-e), a descrição guardada é a oficial do código do serviço, não o texto livre da nota, que pode ter dados do cliente.",
    finalidade: "Você reabrir e comparar cálculos depois e ver o painel do mês (somas por mês e por produto, feitas no seu navegador com o que já está guardado).",
    base: "contrato",
    retencao: "Até você apagar o cálculo (a qualquer momento) ou a conta.",
    onde: "Supabase, em São Paulo. Na importação pelo site, os arquivos XML nunca saem do seu computador (XML mandado a um assistente de IA: veja o item próprio).",
    conta: true,
  },
  {
    id: "classificacoes",
    nome: "Classificações confirmadas (só no navegador)",
    dados:
      "CNPJ ou CPF da empresa das notas e, para cada produto (NCM e CFOP) ou serviço (NBS), a classificação (cClassTrib) que você confirmou. Fica só neste navegador: não é enviado para nós.",
    finalidade: "Não pedir de novo a mesma confirmação na próxima importação da mesma empresa.",
    base: "contrato",
    retencao: "Até você limpar os dados do navegador ou apagar a conta neste navegador.",
    onde: "Só no seu navegador (armazenamento local).",
    conta: true,
  },
  {
    id: "assistentes-ia",
    nome: "Assistentes de IA conectados (só se você conectar)",
    dados:
      "Quais assistentes você autorizou (nome, site e data, guardados pelo login do Supabase), as permissões que você escolheu e cada uso registrado na atividade da conta (ferramenta, assistente e se deu certo; nunca a pergunta nem os números). " +
      "Quando você manda um XML na conversa, o texto da nota passa pelo nosso servidor só para ser lido e calculado na memória: não é guardado nem registrado. Só vira histórico se você ligou \"pode guardar\" e pediu para guardar, com os mesmos campos da importação pelo site (sem dados do cliente final).",
    finalidade: "Você consultar as suas notas e somas de dentro do Claude, do ChatGPT ou de outro assistente, com controle do que ele vê.",
    base: "consentimento",
    retencao:
      "A autorização vale até você desconectar (Minha conta → Acesso e segurança → Assistentes de IA) ou apagar a conta. O acesso entregue ao assistente vence em 1 hora e é renovado enquanto a autorização valer. O que o assistente recebe fica com a empresa dele, pela política dela.",
    onde:
      "Supabase (São Paulo) e Vercel. As respostas vão para a empresa do assistente que você escolheu (por exemplo Anthropic ou OpenAI, que podem tratar fora do Brasil, art. 33, VIII: transferência a seu pedido).",
    conta: true,
  },
  {
    id: "chaves-api",
    nome: "Chaves de API e uso (só se você criar uma chave)",
    dados:
      "Nome que você deu à chave, o começo visível dela (por exemplo cr_AbC123), um resumo embaralhado (sha-256) que não deixa recuperar a chave, datas de criação, último uso e revogação, e quantos pedidos cada chave fez por dia e por rota (e quantos deram erro). Nunca o conteúdo dos pedidos nem o IP.",
    finalidade: "Dar um limite de uso maior a quem integra o site a outro sistema e mostrar quanto foi usado.",
    base: "contrato",
    retencao: "A chave fica até você revogar ou apagar a conta. A contagem diária é apagada depois de 13 meses (limpeza diária automática).",
    onde: "Supabase, em São Paulo. Você vê e revoga em Minha conta → API e integrações.",
    conta: true,
  },
  {
    id: "aprovacoes-assistente",
    nome: "Pedidos de aprovação do assistente de IA (só se você conectar um)",
    dados:
      "Para cada pedido do assistente (guardar notas no histórico ou apagar um cálculo): a ação, um resumo curto (título, empresa e totais de CBS e IBS), a empresa, a situação, as datas e o nome do aplicativo do assistente. " +
      "Enquanto o pedido espera você, guardamos também o necessário para fazer a ação (o cálculo pronto, com os mesmos campos da importação e sem dados do cliente final, ou o número do cálculo a apagar).",
    finalidade: "Nada que mude a sua conta ser feito pelo assistente sem você aprovar (Minha conta → Pendências e aprovações).",
    base: "contrato",
    retencao:
      "O conteúdo para fazer a ação é apagado assim que você aprova ou recusa, ou quando o pedido vence (7 dias). O resumo fica 90 dias para você ver o que decidiu e depois é apagado (limpeza diária automática).",
    onde: "Supabase, em São Paulo.",
    conta: true,
  },
  {
    id: "assinatura",
    nome: "Assinatura",
    dados:
      "No site: códigos da assinatura no Asaas, situação, valor e validade. No Asaas: nome, CPF ou CNPJ e e-mail de quem paga. Dados de cartão ficam só no Asaas.",
    finalidade: "Cobrar a assinatura e liberar o acesso de assinante.",
    base: "contrato",
    retencao:
      "No site, até apagar a conta. A lista de cobranças que aparece na conta é lida do Asaas na hora e não fica guardada no site. No Asaas, pelo prazo que a lei exige para registros de pagamento e fiscais (em geral 5 anos), mesmo depois de cancelar.",
    onde: "Supabase (São Paulo) e Asaas (instituição de pagamento brasileira).",
    conta: true,
  },
  {
    id: "atendimento",
    nome: "Atendimento",
    dados: "O que você escrever para o e-mail de contato.",
    finalidade: "Responder dúvidas e pedidos, inclusive os pedidos sobre seus dados.",
    base: "exercicio-direitos",
    retencao: "Até 5 anos depois do último contato, para comprovar que o pedido foi atendido.",
    onde: "Caixa de e-mail do atendimento.",
    conta: false,
  },
];

/** Direitos do titular (art. 18) e como exercer cada um no site. */
export const DIREITOS: { direito: string; como: string }[] = [
  { direito: "Saber se tratamos dados seus e acessá-los", como: "Minha conta → Privacidade e dados → Baixar meus dados, ou pelo e-mail de contato." },
  { direito: "Corrigir dados incompletos ou errados", como: "Minha conta → Empresa. O e-mail se troca em Minha conta → Acesso e segurança." },
  { direito: "Levar seus dados para outro serviço (portabilidade)", como: "Minha conta → Privacidade e dados → Baixar meus dados (arquivo JSON, formato aberto)." },
  { direito: "Apagar seus dados", como: "Apague um cálculo no histórico, limpe o navegador ou apague a conta inteira em Minha conta → Privacidade e dados. Os dados somem na hora." },
  { direito: "Saber com quem compartilhamos", como: "Nesta página, na coluna “Onde fica”." },
  { direito: "Retirar o consentimento (lista de espera)", como: "Em “Sair da lista de espera” (/lista-espera/sair), digitando o e-mail, a qualquer momento; pelo link do e-mail de aviso; ou pelo contato. O e-mail é apagado na hora, sem precisar de conta." },
  { direito: "Se opor a um tratamento ou pedir revisão", como: "Escreva para o e-mail de contato explicando o pedido." },
  { direito: "Reclamar à ANPD", como: "Autoridade Nacional de Proteção de Dados, em gov.br/anpd." },
];

/** Prazo que nos damos para responder pedidos sobre dados (art. 19, II: até 15 dias). */
export const PRAZO_RESPOSTA_DIAS = 15;

/**
 * O que o site guarda só no navegador (localStorage), sem ir para o banco. A conta lista e
 * limpa estas chaves (Privacidade e dados) e o "Baixar meus dados" inclui o conteúdo delas.
 * Chave nova no navegador? Acrescente aqui.
 */
export const CHAVES_NAVEGADOR: { chave: string; descricao: string }[] = [
  { chave: CHAVES_LOCAIS.local, descricao: "Estado e cidade da última simulação" },
  { chave: CHAVES_LOCAIS.aceite, descricao: "Aceite dos termos feito antes de confirmar o e-mail" },
  { chave: CHAVES_LOCAIS.classificacoes, descricao: "Classificações que você confirmou nas notas, por empresa" },
  { chave: CHAVES_LOCAIS.empresaAtiva, descricao: "Qual empresa da conta está escolhida na troca rápida (só o nome curto e um código)" },
];

/** A chave guardada `existente` pertence ao item `chave` da lista? (Chave terminada em ":" é prefixo.) */
export function chaveDoItem(chave: string, existente: string): boolean {
  return chave.endsWith(":") ? existente.startsWith(chave) : existente === chave;
}

// ----------------------------------------------------------------------------------------
// "Baixar meus dados" (T41)

export type DadosDaConta = {
  usuario: {
    id: string;
    email: string | null;
    criado_em: string | null;
    ultimo_acesso_em: string | null;
    formas_de_entrar: string[];
  };
  perfil: Record<string, unknown> | null;
  aceites: Record<string, unknown>[];
  /** T62: todas as empresas da conta (antes era uma só) */
  empresas: Record<string, unknown>[];
  assinatura: Record<string, unknown> | null;
  calculos: Record<string, unknown>[];
  /** registro de atividades da conta (T48); vazio enquanto o SQL não roda */
  atividades?: Record<string, unknown>[];
  /** T67: assistentes de IA autorizados e as permissões escolhidas */
  assistentesIa?: { permissoes: unknown; conectados: Record<string, unknown>[] };
  /** T68: chaves de API (sem o resumo) e o uso por dia */
  chavesApi?: { chaves: Record<string, unknown>[]; uso: Record<string, unknown>[] };
  /** T69: pedidos de aprovação do assistente (sem os dados da ação) */
  aprovacoes?: Record<string, unknown>[];
  /** o que está guardado só neste navegador */
  navegador: Record<string, string | null>;
};

/**
 * Monta o arquivo de "Baixar meus dados": os dados da conta, com a explicação de cada
 * parte e o que fica com terceiros (que o site não consegue ler, como o cadastro no Asaas).
 */
export function montarExportacao(d: DadosDaConta, geradoEm: Date, versaoTermos: string) {
  return {
    sobre: {
      o_que_e: "Cópia de todos os dados pessoais guardados na sua conta, em formato aberto (JSON).",
      gerado_em: geradoEm.toISOString(),
      versao_da_politica: versaoTermos,
      lei: "Lei 13.709/2018 (LGPD), art. 18, II e V",
      fora_deste_arquivo:
        "Nome, CPF ou CNPJ e e-mail de quem paga ficam no Asaas, que não deixa o site ler esses dados de volta. Registros técnicos de acesso com o IP completo ficam na Vercel e no Supabase por pouco tempo (o registro de atividades acima guarda só o IP mascarado). Para recebê-los, escreva para o contato.",
    },
    tratamentos: TRATAMENTOS.filter((t) => t.conta).map((t) => ({
      nome: t.nome,
      finalidade: t.finalidade,
      base_legal: BASES_LEGAIS[t.base],
      retencao: t.retencao,
      onde: t.onde,
    })),
    conta: d.usuario,
    aceites_dos_termos: d.aceites.length ? d.aceites : d.perfil ? [d.perfil] : [],
    empresas: d.empresas,
    assinatura: d.assinatura,
    historico_de_calculos: d.calculos,
    registro_de_atividades: d.atividades ?? [],
    assistentes_de_ia: d.assistentesIa ?? { permissoes: null, conectados: [] },
    chaves_de_api: d.chavesApi ?? { chaves: [], uso: [] },
    pedidos_de_aprovacao_do_assistente: d.aprovacoes ?? [],
    guardado_neste_navegador: d.navegador,
  };
}

/** Nome do arquivo baixado, com a data (ex.: meus-dados-2026-11-28.json). */
export function nomeArquivoExportacao(data: Date): string {
  return `meus-dados-${data.toISOString().slice(0, 10)}.json`;
}
