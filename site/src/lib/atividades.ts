/**
 * Registro de atividades (T48): como cada registro aparece para a pessoa, em português.
 * Os registros vêm da tabela registro_atividades (SQL 20261201220000), gravados pelo banco e
 * pelo servidor (src/lib/auditoria.ts). Só funções puras (testadas em atividades.test.ts).
 */

export type Atividade = {
  criado_em: string;
  tipo: string;
  resultado: string;
  detalhe: Record<string, unknown> | null;
  ip: string | null;
};

const TITULOS: Record<string, string> = {
  conta_criada: "Conta criada",
  email_confirmado: "E-mail confirmado",
  login: "Entrada na conta",
  sessao_encerrada: "Saída da conta (ou acesso vencido)",
  senha_criada: "Senha criada",
  senha_trocada: "Senha trocada",
  senha_nova_pedida: "Pedido de senha nova (esqueci a senha)",
  troca_email_pedida: "Troca de e-mail pedida",
  email_trocado: "E-mail da conta trocado",
  termos_aceitos: "Termos e privacidade aceitos",
  empresa_salva: "Empresa cadastrada",
  empresa_alterada: "Dados da empresa alterados",
  empresa_apagada: "Empresa apagada",
  calculo_salvo: "Cálculo guardado no histórico",
  calculo_anotado: "Anotação de cálculo editada",
  calculo_movido: "Cálculo mudado de empresa",
  calculo_apagado: "Cálculo apagado do histórico",
  assinatura_mudou: "Assinatura mudou",
  dados_baixados: "Cópia dos dados baixada",
  importacao: "Notas importadas",
  assistente_ia: "Assistente de IA usou a conta",
  assistente_permissoes: "Permissões dos assistentes de IA mudaram",
  chave_api_criada: "Chave de API criada",
  chave_api_revogada: "Chave de API revogada",
  aprovacao_aprovada: "Pedido do assistente de IA aprovado",
  aprovacao_recusada: "Pedido do assistente de IA recusado",
  bloqueio: "Pedido barrado por segurança",
};

const SITUACOES: Record<string, string> = {
  pendente: "esperando pagamento",
  ativa: "ativa",
  atrasada: "pagamento atrasado",
  cancelada: "cancelada",
  suspensa: "suspensa",
};

const MOTIVOS: Record<string, string> = {
  limite_de_pedidos: "muitos pedidos seguidos",
  limite_da_previa: "limite da prévia gratuita",
  importacao_entrar: "importação sem estar na conta",
  importacao_assinar: "importação sem assinatura",
  importacao_indisponivel: "importação fechada",
  aviso_asaas_nao_confere: "aviso de pagamento que não confere com o Asaas",
  webhook_sem_token_valido: "aviso de pagamento sem a senha certa",
};

const FERRAMENTAS_IA: Record<string, string> = {
  listar_empresas: "viu as empresas",
  consultar_notas_fiscais: "leu as notas",
  apurar_periodo: "somou um período",
  identificar_divergencias: "procurou pendências",
  gerar_relatorio: "montou a planilha do mês",
  importar_xml: "calculou XML enviado na conversa",
};

const CAMPOS: Record<string, string> = { uf: "estado", municipio: "cidade", regime: "regime", cnpj: "CNPJ", razao_social: "razão social", apelido: "nome" };

const texto = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

/** Título curto do registro. Tipo desconhecido aparece como está, para nada ficar escondido. */
export function tituloAtividade(a: Pick<Atividade, "tipo">): string {
  return TITULOS[a.tipo] ?? a.tipo;
}

/** Linha de detalhe do registro (aparelho, o que mudou...), sem nada técnico demais. */
export function detalheAtividade(a: Atividade): string {
  const d = a.detalhe ?? {};
  const partes: string[] = [];
  switch (a.tipo) {
    case "login": {
      const aparelho = [texto(d.navegador), texto(d.sistema)].filter((x) => x && x !== "outro").join(" no ");
      if (aparelho) partes.push(`${aparelho}${d.aparelho && d.aparelho !== "desconhecido" ? ` (${texto(d.aparelho)})` : ""}`);
      break;
    }
    case "empresa_alterada":
      if (Array.isArray(d.campos) && d.campos.length) partes.push(`mudou: ${d.campos.map((c) => CAMPOS[String(c)] ?? String(c)).join(", ")}`);
      break;
    case "calculo_salvo":
    case "calculo_apagado":
      if (d.origem) partes.push(d.origem === "xml" ? "importação de notas" : "simulação");
      if (typeof d.itens === "number") partes.push(`${d.itens} ${d.itens === 1 ? "item" : "itens"}`);
      break;
    case "assinatura_mudou":
      partes.push(d.de ? `de ${SITUACOES[texto(d.de)] ?? texto(d.de)} para ${SITUACOES[texto(d.para)] ?? texto(d.para)}` : `pedido criado (${SITUACOES[texto(d.para)] ?? texto(d.para)})`);
      if (typeof d.valido_ate === "string") partes.push(`acesso até ${d.valido_ate.split("-").reverse().join("/")}`);
      break;
    case "termos_aceitos":
      if (d.versao) partes.push(`versão ${texto(d.versao)}`);
      break;
    case "importacao":
      if (typeof d.notas === "number") partes.push(`${d.notas} ${d.notas === 1 ? "nota" : "notas"}`);
      if (typeof d.itens === "number") partes.push(`${d.itens} ${d.itens === 1 ? "item" : "itens"}`);
      break;
    case "assistente_permissoes":
      if (typeof d.ligadas === "number") partes.push(`${d.ligadas} ferramentas ligadas`);
      partes.push(d.guardar ? "pode guardar no histórico" : "não guarda no histórico");
      if (d.todas_as_empresas === false) partes.push("só algumas empresas");
      break;
    case "assistente_ia":
      if (d.ferramenta) partes.push(FERRAMENTAS_IA[texto(d.ferramenta)] ?? texto(d.ferramenta));
      if (d.cliente) partes.push(`assistente ${texto(d.cliente).slice(0, 8)}`);
      break;
    case "bloqueio":
      partes.push(MOTIVOS[texto(d.motivo)] ?? texto(d.motivo));
      break;
  }
  if (a.ip) partes.push(`rede ${a.ip}`);
  return partes.filter(Boolean).join(" · ");
}

/** Registros que merecem atenção (aparecem destacados): mudanças de acesso e bloqueios. */
export function atividadeImportante(a: Pick<Atividade, "tipo" | "resultado">): boolean {
  return a.resultado !== "ok" || ["senha_trocada", "senha_criada", "email_trocado", "troca_email_pedida", "senha_nova_pedida", "assistente_permissoes", "chave_api_criada", "aprovacao_aprovada"].includes(a.tipo);
}
