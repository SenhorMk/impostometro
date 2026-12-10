"use client";

/**
 * LGPD no NAVEGADOR (T41): gravar o aceite dos termos e juntar a cópia dos dados da conta.
 * Usa o login da pessoa (chave publicável + RLS): só lê e grava as próprias linhas.
 */
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { VERSAO_TERMOS } from "./contas";
import { chavesParaApagar, chavesParaExportar, type DadosDaConta } from "./privacidade";
import { COLUNAS_APROVACAO } from "./aprovacoes";

/** O banco ainda não tem a função/tabela (SQL 20261128120000_lgpd.sql não rodou). */
const faltaNoBanco = (codigo?: string) => codigo === "PGRST202" || codigo === "PGRST205" || codigo === "42883" || codigo === "42P01";

/**
 * Grava o aceite da versão atual (perfil + histórico de aceites).
 * Enquanto o SQL novo não roda, cai no jeito antigo (só o primeiro aceite, no perfil).
 */
export async function gravarAceite(sb: SupabaseClient, usuarioId: string): Promise<"ok" | "erro" | "sem-sql"> {
  const r = await sb.rpc("aceitar_termos", { versao: VERSAO_TERMOS });
  if (!r.error) return "ok";
  if (!faltaNoBanco(r.error.code)) return "erro";
  const antigo = await sb.from("perfis").insert({ usuario_id: usuarioId, termos_versao: VERSAO_TERMOS });
  if (!antigo.error) return "ok";
  return antigo.error.code === "23505" ? "sem-sql" : "erro"; // 23505: já tem perfil e não dá para atualizar sem o SQL
}

/** Lê tudo o que a conta tem no banco, para o "Baixar meus dados". Lança erro se algo falhar. */
export async function juntarDados(sb: SupabaseClient, usuario: User): Promise<DadosDaConta> {
  const um = async (tabela: string) => {
    const { data, error } = await sb.from(tabela).select("*").eq("usuario_id", usuario.id).maybeSingle();
    if (error) throw new Error(`${tabela}: ${error.message}`);
    return (data as Record<string, unknown> | null) ?? null;
  };

  // T62: a conta pode ter várias empresas.
  const todas = async (tabela: string) => {
    const { data, error } = await sb.from(tabela).select("*").eq("usuario_id", usuario.id);
    if (error) throw new Error(`${tabela}: ${error.message}`);
    return (data ?? []) as Record<string, unknown>[];
  };

  const aceites = await sb.from("aceites_termos").select("versao, aceito_em").order("aceito_em");
  if (aceites.error && !faltaNoBanco(aceites.error.code)) throw new Error(`aceites_termos: ${aceites.error.message}`);

  // Histórico em páginas: cada cálculo pode ter alguns MB.
  const calculos: Record<string, unknown>[] = [];
  for (let de = 0; ; de += 50) {
    const { data, error } = await sb.from("calculos").select("*").order("criado_em").range(de, de + 49);
    if (error) throw new Error(`calculos: ${error.message}`);
    calculos.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < 50) break;
  }

  // T48: registro de atividades (até 5.000, os mais recentes; ficam no máximo 6 meses).
  const atividades = await sb.from("registro_atividades").select("criado_em, tipo, origem, resultado, detalhe, ip").order("criado_em", { ascending: false }).limit(5000);
  if (atividades.error && !faltaNoBanco(atividades.error.code)) throw new Error(`registro_atividades: ${atividades.error.message}`);

  // T67: assistentes de IA autorizados (o Supabase guarda) e as permissões escolhidas.
  const conectados = await sb.auth.oauth.listGrants().catch(() => ({ data: null }));
  const { data: eu } = await sb.auth.getUser();

  // T68: chaves de API (sem o resumo sha-256) e uso por dia. Sem o SQL do T68, fica vazio.
  const chaves = await sb.from("chaves_api").select("id, nome, prefixo, criada_em, ultimo_uso_em, revogada_em").order("criada_em");
  const uso = await sb.from("uso_api_diario").select("chave_id, dia, rota, pedidos, erros").order("dia");

  // T69: pedidos de aprovação do assistente (o resumo; os dados da ação são temporários). Sem o SQL do T69, fica vazio.
  const aprovacoes = await sb.from("aprovacoes_assistente").select(COLUNAS_APROVACAO).order("criada_em");

  const navegador: Record<string, string | null> = {};
  try {
    for (const chave of chavesParaExportar(Object.keys(localStorage))) navegador[chave] = localStorage.getItem(chave);
  } catch {
    /* sem acesso ao armazenamento do navegador */
  }

  return {
    usuario: {
      id: usuario.id,
      email: usuario.email ?? null,
      criado_em: usuario.created_at ?? null,
      ultimo_acesso_em: usuario.last_sign_in_at ?? null,
      formas_de_entrar: (usuario.identities ?? []).map((i) => i.provider),
    },
    perfil: await um("perfis"),
    aceites: (aceites.data ?? []) as Record<string, unknown>[],
    empresas: await todas("empresas"),
    assinatura: await um("assinaturas"),
    calculos,
    atividades: (atividades.data ?? []) as Record<string, unknown>[],
    assistentesIa: {
      permissoes: (eu.user?.app_metadata as Record<string, unknown> | undefined)?.assistentes_ia ?? null,
      conectados: (conectados.data ?? []).map((g) => ({ assistente: g.client.name, site: g.client.uri, autorizado_em: g.granted_at, escopos: g.scopes })),
    },
    chavesApi: { chaves: (chaves.data ?? []) as Record<string, unknown>[], uso: (uso.data ?? []) as Record<string, unknown>[] },
    aprovacoes: (aprovacoes.data ?? []) as Record<string, unknown>[],
    navegador,
  };
}

/** Depois de apagar a conta: tira deste navegador o aceite e as classificações confirmadas. */
export function limparNavegadorDaConta(): void {
  try {
    for (const chave of chavesParaApagar(Object.keys(localStorage))) localStorage.removeItem(chave);
  } catch {
    /* sem acesso ao armazenamento do navegador */
  }
}
