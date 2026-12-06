"use client";

/**
 * Empresas da conta no NAVEGADOR (T62): lista, cria, altera, apaga e a troca rápida.
 *
 * Usa o login da pessoa (chave publicável + RLS): o banco só devolve e só aceita as empresas da
 * própria conta. A empresa ATIVA é só uma preferência deste navegador (localStorage); ela nunca
 * dá acesso a nada: se o id guardado não estiver na lista que o banco devolveu, vale a primeira.
 *
 * Enquanto o SQL do T62 (20261206150000_varias_empresas.sql) não roda no Supabase, o banco ainda
 * tem uma empresa por conta (sem a coluna id). Nesse caso o site funciona no "modo antigo":
 * uma empresa, salva como antes, e a troca rápida fica escondida.
 */
import { useEffect, useSyncExternalStore } from "react";
import { CHAVES_LOCAIS } from "./privacidade";
import type { Empresa } from "./contas";
import { escolherAtiva, ordenarEmpresas, type EmpresaSalva } from "./empresas";
import { supabase } from "./supabase-navegador";

const COLUNAS = "id, apelido, criado_em, uf, municipio, regime, cnpj, razao_social";
const COLUNAS_ANTIGAS = "uf, municipio, regime, cnpj, razao_social";

/** Postgres 42703 = coluna não existe; PGRST204 = PostgREST não achou a coluna. */
export const semColunaNova = (e: { code?: string } | null) => e?.code === "42703" || e?.code === "PGRST204";

/** Id de mentira da empresa no modo antigo (a chave ainda é a conta). Nunca vai para o banco. */
export const ID_ANTIGO = "empresa-da-conta";

export type EstadoEmpresas = {
  usuario: string | null;
  carregando: boolean;
  erro: boolean;
  /** "varias": SQL do T62 aplicado. "antigo": uma empresa por conta, como antes. */
  modo: "varias" | "antigo";
  empresas: EmpresaSalva[];
  ativa: string | null;
};

const VAZIO: EstadoEmpresas = { usuario: null, carregando: true, erro: false, modo: "varias", empresas: [], ativa: null };
let estado: EstadoEmpresas = VAZIO;
const ouvintes = new Set<() => void>();

function mudar(novo: Partial<EstadoEmpresas>) {
  estado = { ...estado, ...novo };
  for (const o of ouvintes) o();
}

/* Empresa ativa guardada neste navegador: { usuario, id, apelido }. Só ids e o nome curto. */
type Guardada = { usuario: string; id: string; apelido: string };

function lerGuardada(usuario: string): Guardada | null {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVES_LOCAIS.empresaAtiva) ?? "null") as Guardada | null;
    return g && g.usuario === usuario && typeof g.id === "string" ? g : null;
  } catch {
    return null;
  }
}

function guardar(usuario: string, e: EmpresaSalva | undefined) {
  try {
    if (e) localStorage.setItem(CHAVES_LOCAIS.empresaAtiva, JSON.stringify({ usuario, id: e.id, apelido: e.apelido } satisfies Guardada));
    else localStorage.removeItem(CHAVES_LOCAIS.empresaAtiva);
  } catch {
    /* sem acesso ao armazenamento: a troca vale só nesta aba */
  }
}

/** Busca as empresas da conta no banco e escolhe a ativa. */
export async function carregarEmpresas(usuario: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  if (estado.usuario !== usuario) mudar({ ...VAZIO, usuario });
  const novo = await sb.from("empresas").select(COLUNAS).order("criado_em");
  if (estado.usuario !== usuario) return; // trocou de conta no meio
  if (!novo.error) {
    const empresas = ordenarEmpresas((novo.data ?? []) as unknown as EmpresaSalva[]);
    const ativa = escolherAtiva(empresas, lerGuardada(usuario)?.id ?? null);
    guardar(usuario, empresas.find((e) => e.id === ativa));
    return mudar({ carregando: false, erro: false, modo: "varias", empresas, ativa });
  }
  if (!semColunaNova(novo.error)) return mudar({ carregando: false, erro: true });
  // Modo antigo: uma empresa por conta (chave = usuario_id).
  const antigo = await sb.from("empresas").select(COLUNAS_ANTIGAS).eq("usuario_id", usuario).maybeSingle();
  if (estado.usuario !== usuario) return;
  if (antigo.error) return mudar({ carregando: false, erro: true });
  const e = antigo.data as Empresa | null;
  const empresas = e ? [{ ...e, id: ID_ANTIGO, apelido: e.razao_social ?? "Minha empresa", criado_em: "" }] : [];
  mudar({ carregando: false, erro: false, modo: "antigo", empresas, ativa: empresas[0]?.id ?? null });
}

/** Troca rápida: muda a empresa ativa (nesta aba e nas próximas visitas deste navegador). */
export function trocarEmpresa(id: string) {
  const e = estado.empresas.find((x) => x.id === id);
  if (!e || !estado.usuario) return;
  guardar(estado.usuario, e);
  mudar({ ativa: id });
}

/** Cria (sem id) ou altera (com id) uma empresa. Devolve a empresa salva ou a mensagem de erro. */
export async function salvarEmpresa(usuario: string, dados: Empresa & { apelido: string }, id: string | null): Promise<EmpresaSalva | string> {
  const sb = supabase()!;
  if (estado.modo === "antigo") {
    const { error } = await sb.from("empresas").upsert({ usuario_id: usuario, ...semApelido(dados), atualizado_em: new Date().toISOString() });
    if (error) return "Não conseguimos salvar. Tente de novo.";
    await carregarEmpresas(usuario);
    return estado.empresas[0];
  }
  const r = id
    ? await sb.from("empresas").update({ ...dados, atualizado_em: new Date().toISOString() }).eq("id", id).select(COLUNAS).single()
    : await sb.from("empresas").insert(dados).select(COLUNAS).single();
  if (r.error) {
    if (r.error.code === "23505") return "Esse CNPJ já está cadastrado em outra empresa desta conta.";
    if (r.error.code === "23514" && /chegou a/.test(r.error.message)) return r.error.message;
    return "Não conseguimos salvar. Tente de novo.";
  }
  const salva = r.data as unknown as EmpresaSalva;
  const empresas = ordenarEmpresas([...estado.empresas.filter((e) => e.id !== salva.id), salva]);
  // Empresa nova vira a ativa: quem cadastra um cliente geralmente vai calcular para ele em seguida.
  if (!id) guardar(usuario, salva);
  mudar({ empresas, ativa: id ? estado.ativa : salva.id });
  return salva;
}

function semApelido(d: Empresa & { apelido: string }): Empresa {
  return { uf: d.uf, municipio: d.municipio, regime: d.regime, cnpj: d.cnpj, razao_social: d.razao_social };
}

/** Quantos cálculos guardados a empresa tem (para avisar antes de apagar). */
export async function contarCalculosDaEmpresa(id: string): Promise<number | null> {
  const { count, error } = await supabase()!.from("calculos").select("id", { count: "exact", head: true }).eq("empresa_id", id);
  return error || count === null ? null : count;
}

/** Apaga a empresa. O banco apaga junto os cálculos dela (on delete cascade). */
export async function apagarEmpresa(usuario: string, id: string): Promise<boolean> {
  const sb = supabase()!;
  const { error } = estado.modo === "antigo" ? await sb.from("empresas").delete().eq("usuario_id", usuario) : await sb.from("empresas").delete().eq("id", id);
  if (error) return false;
  const empresas = estado.empresas.filter((e) => e.id !== id);
  const ativa = escolherAtiva(empresas, estado.ativa === id ? null : estado.ativa);
  guardar(usuario, empresas.find((e) => e.id === ativa));
  mudar({ empresas, ativa });
  return true;
}

/**
 * Para quem grava no histórico fora da área da conta (calculadora da página inicial):
 * a empresa ativa deste navegador, se for da conta logada. O banco confere de novo.
 */
export function empresaAtivaGuardada(usuario: string): { id: string; apelido: string } | null {
  const g = lerGuardada(usuario);
  return g && g.id !== ID_ANTIGO ? { id: g.id, apelido: g.apelido } : null;
}

function assinar(o: () => void) {
  ouvintes.add(o);
  return () => ouvintes.delete(o);
}

/** As empresas da conta logada (carrega na primeira vez). Todos os componentes veem o mesmo estado. */
export function useEmpresas(usuario: string | null): EstadoEmpresas {
  const atual = useSyncExternalStore(assinar, () => estado, () => VAZIO);
  useEffect(() => {
    if (usuario && estado.usuario !== usuario) void carregarEmpresas(usuario);
  }, [usuario]);
  return usuario && atual.usuario === usuario ? atual : VAZIO;
}
