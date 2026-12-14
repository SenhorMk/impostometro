/**
 * Escrita de telemetria no servidor. T73: usa a chave secreta (admin), que fica só na Vercel;
 * a chave pública deixou de poder gravar nesta tabela (SQL 20261214120000_protecao_banco.sql),
 * para ninguém de fora encher a lista com lixo.
 */
import { normalizar } from "./busca.ts";
import { admin } from "./supabase-servidor.ts";

export function termoParaRegistro(consulta: string): string | null {
  const termo = normalizar(consulta).replace(/\s+/g, " ");
  const numeros = termo.replace(/\D/g, "");
  // Filtro preventivo; não classifica nomes próprios nem garante anonimização.
  if (termo.length < 2 || termo.length > 120 || /[@:/\\]|\b(?:cpf|cnpj)\b/.test(termo) || numeros.length >= 10) return null;
  return termo;
}

export async function registrarBuscaSemResultado(
  consulta: string,
  versaoTabela: string,
  dataSimulacao: string,
): Promise<"gravado" | "ignorado" | "desativado" | "falha"> {
  const termo = termoParaRegistro(consulta);
  if (!termo) return "ignorado";
  const sb = admin();
  if (!sb) return "desativado";

  try {
    const { error } = await sb
      .from("buscas_sem_resultado")
      .insert({ termo, versao_tabela: versaoTabela, data_simulacao: dataSimulacao })
      .abortSignal(AbortSignal.timeout(2000));
    if (!error) return "gravado";
    console.warn("Registro de busca indisponível", { codigo: error.code });
  } catch {
    console.warn("Registro de busca indisponível: conexão ou configuração.");
  }
  return "falha";
}
