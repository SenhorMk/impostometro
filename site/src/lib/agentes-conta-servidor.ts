/**
 * Conector com login (T67), parte do SERVIDOR: lê a conta no Supabase e monta o servidor MCP.
 *
 * Isolamento: toda leitura usa um cliente do Supabase com o TOKEN DA PRÓPRIA PESSOA. As regras
 * do banco (RLS) só deixam ver as linhas dela, e as regras do SQL 20261210180000 impedem o token de
 * assistente de gravar ou apagar. A chave secreta só entra em dois lugares: conferir o token
 * (agentes-oauth.ts) e guardar uma importação quando a pessoa liberou (com usuario_id fixo).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { decidirImportacao } from "./acesso-regras.ts";
import { assinaturaDe, modoAtual } from "./acesso.ts";
import { FERRAMENTAS } from "./agentes-ferramentas.ts";
import { EXECUTORES, type ContextoConta, type DecisaoImportacao, type FonteDaConta } from "./agentes-conta.ts";
import { FERRAMENTAS_DA_CONTA, INSTRUCOES_CONTA } from "./agentes-conta-ferramentas.ts";
import { INFO_SERVIDOR, type ConfigMcp, type FerramentaMcp } from "./agentes-mcp.ts";
import { urlSupabase, type Autenticado } from "./agentes-oauth.ts";
import { podeUsar } from "./agentes-permissoes.ts";
import { registrarAssistente } from "./auditoria.ts";
import type { EmpresaSalva } from "./empresas.ts";
import type { CalculoSalvo, DetalheXml, NovoCalculo } from "./historico.ts";
import { COLUNAS_APROVACAO, type AprovacaoSalva, type NovaAprovacao } from "./aprovacoes.ts";
import { admin } from "./supabase-servidor.ts";

/** Pedidos por minuto por conta (todas as mensagens juntas). */
export const LIMITE_CONTA_POR_MINUTO = 60;
/** Uma mensagem com 20 XMLs cabe com folga; a Vercel corta em 4,5 MB. */
export const TAMANHO_MAXIMO_CONTA = 3_000_000;

const COLUNAS_CALCULO =
  "id, criado_em, origem, titulo, base_centavos, cbs_centavos, ibs_centavos, itens_calculados, itens_com_erro, versao_motor, versao_tabela_motor, versao_tabela_aliquotas, periodo_inicio, periodo_fim, anotacao, empresa_id";

function clienteDaPessoa(token: string): SupabaseClient {
  const url = urlSupabase();
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) throw new Error("Supabase sem configuração");
  return createClient(url, chave, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function fonteDaConta(auth: Autenticado): FonteDaConta {
  const sb = clienteDaPessoa(auth.token);
  return {
    async empresas() {
      const { data, error } = await sb.from("empresas").select("id, apelido, uf, municipio, regime, cnpj, razao_social, criado_em").order("criado_em").limit(100);
      if (error) throw new Error("falha ao ler empresas");
      return (data ?? []) as EmpresaSalva[];
    },
    async calculosXml() {
      const { data, error } = await sb.from("calculos").select(COLUNAS_CALCULO).eq("origem", "xml").order("criado_em", { ascending: false }).limit(2000);
      if (error) throw new Error("falha ao ler o histórico");
      return (data ?? []) as unknown as CalculoSalvo[];
    },
    async detalhes(ids) {
      const mapa = new Map<string, DetalheXml | null>();
      for (let i = 0; i < ids.length; i += 6) {
        const { data, error } = await sb.from("calculos").select("id, detalhe").in("id", ids.slice(i, i + 6));
        if (error) throw new Error("falha ao ler o histórico");
        for (const l of (data ?? []) as { id: string; detalhe: unknown }[]) {
          const d = l.detalhe as DetalheXml | null;
          mapa.set(l.id, d && d.tipo === "xml" ? d : null);
        }
      }
      return mapa;
    },
    async guardar(novo: NovoCalculo) {
      // O token de assistente não grava (regra do banco); quem grava é o servidor, com o dono fixo.
      const sbAdmin = admin();
      if (!sbAdmin) throw new Error("banco sem chave secreta");
      if (novo.empresa_id) {
        const { data } = await sb.from("empresas").select("id").eq("id", novo.empresa_id).maybeSingle();
        if (!data) throw new Error("empresa de outra conta");
      }
      const { data, error } = await sbAdmin.from("calculos").insert({ ...novo, usuario_id: auth.usuario.id }).select("id").single();
      if (error) throw new Error(/2\.000 cálculos/.test(error.message) ? "O histórico chegou a 2.000 cálculos. Apague alguns antigos no site para guardar novos." : "falha ao guardar");
      return { id: (data as { id: string }).id };
    },
    async aprovacoes() {
      const { data, error } = await sb.from("aprovacoes_assistente").select(COLUNAS_APROVACAO).order("criada_em", { ascending: false }).limit(50);
      if (error) throw new Error("falha ao ler os pedidos");
      return (data ?? []) as AprovacaoSalva[];
    },
    async pedirAprovacao(nova: NovaAprovacao) {
      // O token de assistente não grava; o servidor grava o pedido com o dono fixo. A ação só
      // acontece quando a pessoa aprova no site (rota /api/conta/aprovacoes, que recusa token de assistente).
      const sbAdmin = admin();
      if (!sbAdmin) throw new Error("banco sem chave secreta");
      if (nova.empresa_id) {
        const { data } = await sb.from("empresas").select("id").eq("id", nova.empresa_id).maybeSingle();
        if (!data) throw new Error("empresa de outra conta");
      }
      const { data, error } = await sbAdmin
        .from("aprovacoes_assistente")
        .insert({ ...nova, usuario_id: auth.usuario.id, assistente: auth.clienteId?.slice(0, 80) ?? null })
        .select("id, vence_em")
        .single();
      if (error) throw new Error(/Limite de 20/.test(error.message) ? "Limite de 20 pedidos esperando aprovação. Peça para a pessoa aprovar ou recusar alguns no site." : "falha ao criar o pedido");
      return data as { id: string; vence_em: string };
    },
  };
}

/** Mesma regra de quem pode importar da tela do site (docs/acesso.md), para esta conta. */
async function acessoImportacao(auth: Autenticado): Promise<DecisaoImportacao> {
  const modo = modoAtual();
  let assinatura: Awaited<ReturnType<typeof assinaturaDe>> | "erro" = null;
  if (modo.modo !== "fechado") {
    try {
      assinatura = await assinaturaDe(auth.usuario.id);
    } catch {
      assinatura = "erro";
    }
  }
  const d = decidirImportacao(modo.modo, { logado: true, assinatura });
  return { status: d.status, situacao: d.situacao, limiteNotas: d.limiteNotas, mensagem: d.mensagem };
}

/** Monta o servidor MCP da conta: ferramentas públicas + privadas, limites e auditoria. */
export function configDaConta(request: Request, auth: Autenticado): ConfigMcp {
  const ctx: ContextoConta = { fonte: fonteDaConta(auth), permissoes: auth.permissoes, acessoImportacao: () => acessoImportacao(auth) };
  const privadas: FerramentaMcp[] = FERRAMENTAS_DA_CONTA.map((f) => ({
    ...f,
    executar: async (entrada: unknown) => {
      try {
        return await EXECUTORES[f.nome](entrada, ctx);
      } catch (e) {
        // Sem dado pessoal no log: só o nome da ferramenta e o tipo do erro.
        console.error("[mcp-conta] falha", f.nome, e instanceof Error ? e.message.slice(0, 80) : "erro");
        return { ok: false, erro: { codigo: "FALHA_TECNICA", mensagem: "Não deu para ler a conta agora. Tente de novo em instantes." } };
      }
    },
  }));
  const nomesPrivados = new Set<string>(FERRAMENTAS_DA_CONTA.map((f) => f.nome));
  return {
    ferramentas: [...privadas, ...FERRAMENTAS],
    instrucoes: INSTRUCOES_CONTA,
    info: { ...INFO_SERVIDOR, name: "calcula-reforma-conta", title: "Calcula Reforma by mkautobots (sua conta)" },
    limite: { chave: `mcp-conta:${auth.usuario.id}`, porMinuto: LIMITE_CONTA_POR_MINUTO },
    tamanhoMaximo: TAMANHO_MAXIMO_CONTA,
    cache: "private",
    aoChamar: (nome, ok, dados) => {
      if (!nomesPrivados.has(nome)) return; // ferramentas públicas não leem a conta
      const codigo = (dados as { erro?: { codigo?: string } })?.erro?.codigo;
      const negado = !podeUsar(auth.permissoes, nome) || codigo === "GUARDAR_DESLIGADO" || codigo === "IMPORTACAO_INDISPONIVEL";
      registrarAssistente(request, auth.usuario.id, nome, auth.clienteId, ok ? "ok" : negado ? "negado" : codigo === "FALHA_TECNICA" ? "erro" : "ok");
    },
  };
}
