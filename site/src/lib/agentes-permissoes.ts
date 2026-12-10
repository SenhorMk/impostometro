/**
 * Permissões dos assistentes de IA conectados à conta (T67). Só funções puras (testadas em
 * agentes-conta.test.ts).
 *
 * A pessoa escolhe, em Minha conta > Acesso e segurança > Assistentes de IA:
 *  - quais ferramentas privadas os assistentes podem usar (uma chave por ferramenta);
 *  - quais empresas da conta eles enxergam (todas ou só algumas);
 *  - se podem GUARDAR uma importação no histórico (desligado até a pessoa ligar).
 *
 * Onde fica guardado: no "app_metadata" do usuário no Supabase. Só o servidor do site (com a
 * chave secreta) consegue mudar esse campo; nem a própria pessoa nem o assistente conseguem
 * escrever nele direto. A tela da conta muda pela rota /api/conta/assistentes, que recusa
 * token de assistente. Nada novo no banco.
 */

export const FERRAMENTAS_PRIVADAS = [
  "listar_empresas",
  "consultar_notas_fiscais",
  "apurar_periodo",
  "identificar_divergencias",
  "gerar_relatorio",
  "importar_xml",
  "conciliar_notas",
  "acompanhar_pendencias",
  "pedir_aprovacao",
  "ver_aprovacoes",
] as const;

export type NomePrivada = (typeof FERRAMENTAS_PRIVADAS)[number];

export type Permissoes = {
  ferramentas: Record<NomePrivada, boolean>;
  /** importar_xml pode guardar o resultado no histórico (só quando o pedido também pede guardar) */
  guardar: boolean;
  /** "todas" ou a lista de ids das empresas que os assistentes enxergam */
  empresas: "todas" | string[];
  /** quando a pessoa mudou pela última vez (null = nunca mexeu, vale o padrão) */
  atualizadoEm: string | null;
};

/** Campo dentro do app_metadata. */
export const CHAVE_METADADOS = "assistentes_ia";

/** Padrão: tudo que só LÊ ligado; guardar no histórico desligado; todas as empresas. */
export const PERMISSOES_PADRAO: Permissoes = {
  ferramentas: {
    listar_empresas: true,
    consultar_notas_fiscais: true,
    apurar_periodo: true,
    identificar_divergencias: true,
    gerar_relatorio: true,
    importar_xml: true,
    conciliar_notas: true,
    acompanhar_pendencias: true,
    pedir_aprovacao: true,
    ver_aprovacoes: true,
  },
  guardar: false,
  empresas: "todas",
  atualizadoEm: null,
};

/** Como cada ferramenta aparece na tela da conta e no consentimento. */
export const NOMES_FERRAMENTAS: Record<NomePrivada, { titulo: string; explicacao: string }> = {
  listar_empresas: { titulo: "Ver as empresas da conta", explicacao: "Nome, CNPJ, cidade e regime das empresas cadastradas." },
  consultar_notas_fiscais: { titulo: "Ler as notas já calculadas", explicacao: "Notas guardadas no histórico, item por item, com a CBS e o IBS de cada uma." },
  apurar_periodo: { titulo: "Somar o mês", explicacao: "Total de CBS e IBS das notas de um mês e o que mais pesou." },
  identificar_divergencias: { titulo: "Apontar pendências", explicacao: "Itens não calculados, classificações não confirmadas, notas faltando e cálculos com alíquota antiga." },
  gerar_relatorio: { titulo: "Montar a planilha do mês", explicacao: "A mesma planilha do painel, para mandar ao contador." },
  importar_xml: { titulo: "Calcular XML que você enviar na conversa", explicacao: "Lê e calcula as notas na hora. Só guarda no histórico se a opção abaixo estiver ligada." },
  conciliar_notas: { titulo: "Conferir o imposto destacado nas notas", explicacao: "Compara a CBS e o IBS que a nota destacou com o que a calculadora calculou. Só compara." },
  acompanhar_pendencias: { titulo: "Acompanhar pendências", explicacao: "Lista única do que falta resolver em cada empresa: meses sem nota, diferenças e pedidos esperando você." },
  pedir_aprovacao: { titulo: "Pedir sua aprovação", explicacao: "Propor guardar notas ou apagar um cálculo. Nada é feito até você aprovar no site." },
  ver_aprovacoes: { titulo: "Ver seus pedidos de aprovação", explicacao: "Saber se você aprovou, recusou ou se o pedido venceu." },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ehObjeto = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);

/** Lê as permissões guardadas no app_metadata (qualquer coisa estranha vira o padrão). */
export function lerPermissoes(appMetadata: unknown): Permissoes {
  const bruto = ehObjeto(appMetadata) ? appMetadata[CHAVE_METADADOS] : undefined;
  if (!ehObjeto(bruto)) return { ...PERMISSOES_PADRAO, ferramentas: { ...PERMISSOES_PADRAO.ferramentas } };
  const ferramentas = { ...PERMISSOES_PADRAO.ferramentas };
  if (ehObjeto(bruto.ferramentas))
    for (const nome of FERRAMENTAS_PRIVADAS) if (typeof bruto.ferramentas[nome] === "boolean") ferramentas[nome] = bruto.ferramentas[nome] as boolean;
  const empresas =
    Array.isArray(bruto.empresas) && bruto.empresas.every((e) => typeof e === "string" && UUID.test(e)) ? (bruto.empresas as string[]).slice(0, 100) : "todas";
  return {
    ferramentas,
    guardar: bruto.guardar === true,
    empresas,
    atualizadoEm: typeof bruto.atualizadoEm === "string" ? bruto.atualizadoEm : null,
  };
}

/** Confere o que a tela da conta mandou. Devolve as permissões limpas ou o erro. */
export function validarPermissoes(entrada: unknown, agora = new Date()): Permissoes | { erro: string } {
  if (!ehObjeto(entrada)) return { erro: "Mande as permissões em JSON." };
  if (!ehObjeto(entrada.ferramentas)) return { erro: "Faltou a lista de ferramentas." };
  const ferramentas = {} as Record<NomePrivada, boolean>;
  for (const nome of FERRAMENTAS_PRIVADAS) {
    const v = entrada.ferramentas[nome];
    if (typeof v !== "boolean") return { erro: `Faltou ligar ou desligar: ${nome}.` };
    ferramentas[nome] = v;
  }
  const sobra = Object.keys(entrada.ferramentas).filter((k) => !(FERRAMENTAS_PRIVADAS as readonly string[]).includes(k));
  if (sobra.length) return { erro: `Ferramenta desconhecida: ${sobra[0]}.` };
  if (typeof entrada.guardar !== "boolean") return { erro: "Faltou dizer se pode guardar no histórico." };
  let empresas: Permissoes["empresas"];
  if (entrada.empresas === "todas") empresas = "todas";
  else if (Array.isArray(entrada.empresas) && entrada.empresas.length <= 100 && entrada.empresas.every((e) => typeof e === "string" && UUID.test(e)))
    empresas = [...new Set(entrada.empresas as string[])];
  else return { erro: "Empresas: mande \"todas\" ou a lista de empresas." };
  return { ferramentas, guardar: entrada.guardar, empresas, atualizadoEm: agora.toISOString() };
}

export const podeUsar = (p: Permissoes, nome: string) => (FERRAMENTAS_PRIVADAS as readonly string[]).includes(nome) && p.ferramentas[nome as NomePrivada] === true;

/** A empresa (ou "sem empresa" = null) está liberada para os assistentes? */
export const empresaLiberada = (p: Permissoes, empresaId: string | null | undefined) =>
  p.empresas === "todas" || (typeof empresaId === "string" && p.empresas.includes(empresaId));

/** Caminho no site para mudar as permissões (vai nas mensagens de erro para a IA repassar). */
export const ONDE_MUDAR = "Minha conta > Acesso e segurança > Assistentes de IA";

/**
 * Endereços de volta dos assistentes mais usados (revisão de segurança 3, dez/2026).
 * Qualquer um pode registrar um "assistente" no login (registro dinâmico do OAuth) e dar a ele
 * o nome que quiser, como "Claude". O nome não prova nada; o endereço de volta, sim. Quando ele
 * não é de um assistente conhecido, a tela de autorização mostra um alerta antes do botão.
 */
export const DESTINOS_CONHECIDOS = ["claude.ai", "claude.com", "anthropic.com", "chatgpt.com", "openai.com"] as const;

export function destinoConhecido(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/\.$/, "");
  return DESTINOS_CONHECIDOS.some((d) => h === d || h.endsWith(`.${d}`));
}
