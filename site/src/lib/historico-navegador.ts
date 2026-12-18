"use client";

/**
 * Histórico de cálculos no NAVEGADOR (T18): grava, lista, abre e apaga.
 * Usa o login da pessoa (chave publicável + RLS): cada conta só mexe nas próprias linhas.
 * Sem login ou sem contas configuradas, salvar não faz nada.
 */
import { LIMITE_ANOTACAO, type CalculoSalvo, type Detalhe, type NovoCalculo } from "./historico";
import { empresaAtivaGuardada } from "./empresas-navegador";
import { supabase } from "./supabase-navegador";

const COLUNAS_LISTA =
  "id, criado_em, origem, titulo, base_centavos, cbs_centavos, ibs_centavos, itens_calculados, itens_com_erro, versao_motor, versao_tabela_motor, versao_tabela_aliquotas";
/** Colunas do T43 (migração 20261130120000). Enquanto o SQL não roda no Supabase, o site segue sem elas. */
const COLUNAS_T43 = "periodo_inicio, periodo_fim, anotacao";
/** Coluna do T62 (migração 20261206150000). Sem ela, o histórico continua sem separar por empresa. */
const COLUNAS_T62 = "empresa_id";

/** O banco ainda não tem as colunas do T43? (Postgres 42703 = coluna não existe; PGRST204 = PostgREST não achou a coluna) */
const semColunasT43 = (e: { code?: string } | null) => e?.code === "42703" || e?.code === "PGRST204";

/**
 * Grava no histórico se houver alguém logado. Nunca atrapalha o cálculo: falhas só vão para o console.
 * T62: `empresaId` diz de qual empresa da conta é o cálculo; sem ele, vai para a empresa ativa deste
 * navegador. O banco confere que a empresa é da mesma conta; se ela não existir mais (apagada em
 * outra aba) ou o banco ainda não separar por empresa, o cálculo fica guardado sem empresa.
 */
export async function salvarNoHistorico(
  calculo: NovoCalculo | null,
  empresaId?: string | null,
): Promise<{ estado: "salvo"; empresa: string | null; id: string | null } | { estado: "sem-login" | "falha" }> {
  const sb = supabase();
  if (!sb || !calculo) return { estado: "sem-login" };
  const { data } = await sb.auth.getSession();
  if (!data.session) return { estado: "sem-login" };
  const guardada = empresaAtivaGuardada(data.session.user.id);
  const empresa = empresaId === undefined ? (guardada?.id ?? null) : empresaId;
  let apelido = empresa && guardada?.id === empresa ? guardada.apelido : null;
  // .select("id"): devolve o id do cálculo guardado, para a tela linkar direto para ele no histórico.
  const inserir = (linha: object) => sb.from("calculos").insert(linha).select("id").maybeSingle();
  let { data: salvo, error } = await inserir(empresa ? { ...calculo, empresa_id: empresa } : calculo);
  if (empresa && (error?.code === "23503" || (semColunasT43(error) && /empresa_id/.test(error?.message ?? "")))) {
    // empresa apagada ou banco sem o T62: guarda sem empresa (melhor do que perder o cálculo)
    apelido = null;
    ({ data: salvo, error } = await inserir(calculo));
  }
  if (semColunasT43(error)) {
    // Banco sem a migração do T43: grava sem o período (a lista usa a data do cálculo).
    const semPeriodo = { ...calculo };
    delete semPeriodo.periodo_inicio;
    delete semPeriodo.periodo_fim;
    ({ data: salvo, error } = await inserir(semPeriodo));
  }
  if (error) {
    console.warn("Não foi possível salvar no histórico", error.code);
    return { estado: "falha" };
  }
  return { estado: "salvo", empresa: apelido, id: (salvo as { id?: string } | null)?.id ?? null };
}

/**
 * Lista o histórico. `anotacoes` diz se o banco já aceita anotar (migração do T43 aplicada) e
 * `porEmpresa` se já separa por empresa (T62). A lista traz a conta inteira (a RLS garante que é
 * só a da pessoa); o filtro por empresa é feito na tela.
 */
export async function listarHistorico(limite = 2000): Promise<{ itens: CalculoSalvo[]; anotacoes: boolean; porEmpresa: boolean }> {
  const consulta = (colunas: string) =>
    supabase()!.from("calculos").select(colunas).order("criado_em", { ascending: false }).limit(limite);
  const t55 = await consulta(`${COLUNAS_LISTA}, ${COLUNAS_T43}, ${COLUNAS_T62}`);
  if (!t55.error) return { itens: (t55.data ?? []) as unknown as CalculoSalvo[], anotacoes: true, porEmpresa: true };
  if (!semColunasT43(t55.error)) throw new Error(t55.error.message);
  const novo = await consulta(`${COLUNAS_LISTA}, ${COLUNAS_T43}`);
  if (!novo.error) return { itens: (novo.data ?? []) as unknown as CalculoSalvo[], anotacoes: true, porEmpresa: false };
  if (!semColunasT43(novo.error)) throw new Error(novo.error.message);
  const antigo = await consulta(COLUNAS_LISTA);
  if (antigo.error) throw new Error(antigo.error.message);
  return { itens: (antigo.data ?? []) as unknown as CalculoSalvo[], anotacoes: false, porEmpresa: false };
}

/** T62: muda o cálculo de empresa (null = sem empresa). O banco recusa empresa de outra conta. */
export async function moverNoHistorico(id: string, empresaId: string | null): Promise<void> {
  const { error } = await supabase()!.from("calculos").update({ empresa_id: empresaId }).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Grava (ou apaga, com texto vazio) a anotação de um cálculo. Só a coluna anotacao pode ser alterada. */
export async function anotarNoHistorico(id: string, texto: string): Promise<string | null> {
  const anotacao = texto.trim().slice(0, LIMITE_ANOTACAO) || null;
  const { error } = await supabase()!.from("calculos").update({ anotacao }).eq("id", id);
  if (error) throw new Error(error.message);
  return anotacao;
}

export async function abrirDoHistorico(id: string): Promise<Detalhe | null> {
  const { data, error } = await supabase()!.from("calculos").select("detalhe").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.detalhe as Detalhe | null) ?? null;
}

export async function apagarDoHistorico(id: string): Promise<void> {
  const { error } = await supabase()!.from("calculos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * T59 (painel do mês): lê o resultado completo de vários cálculos, poucos por vez (cada um pode ter
 * alguns MB). Só lê: nada é gravado nem recalculado. `aoAvancar` recebe quantos já foram lidos.
 */
export async function abrirVariosDoHistorico(
  ids: string[],
  aoAvancar?: (lidos: number) => void,
): Promise<Map<string, Detalhe | null>> {
  const lidos = new Map<string, Detalhe | null>();
  const POR_VEZ = 5;
  for (let i = 0; i < ids.length; i += POR_VEZ) {
    const parte = ids.slice(i, i + POR_VEZ);
    const { data, error } = await supabase()!.from("calculos").select("id, detalhe").in("id", parte);
    if (error) throw new Error(error.message);
    for (const linha of (data ?? []) as { id: string; detalhe: Detalhe | null }[]) lidos.set(linha.id, linha.detalhe ?? null);
    aoAvancar?.(Math.min(i + POR_VEZ, ids.length));
  }
  return lidos;
}
