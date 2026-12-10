/**
 * Chaves da API no SERVIDOR (T68): confere a chave mandada no pedido e conta o uso.
 *
 * - A conferência guarda o resultado na memória da instância por 60 segundos (para não ir ao
 *   banco a cada pedido). Revogar uma chave vale em até 1 minuto.
 * - A contagem é feita depois de responder (after) e nunca derruba a resposta.
 * - Banco sem a tabela (SQL do T68 ainda não aplicado) = toda chave é recusada com aviso claro;
 *   a API sem chave segue igual.
 */
import { after } from "next/server";
import { resumoDaChave } from "./chaves-api.ts";
import { admin } from "./supabase-servidor.ts";

export type ChaveConferida = { id: string; usuario: string };
type Guardada = { quando: number; chave: ChaveConferida | null };

const memoria = new Map<string, Guardada>();
const VALIDADE_MS = 60_000;

export async function conferirChave(chave: string): Promise<ChaveConferida | null | "indisponivel"> {
  const resumo = await resumoDaChave(chave);
  const guardada = memoria.get(resumo);
  if (guardada && Date.now() - guardada.quando < VALIDADE_MS) return guardada.chave;
  const sb = admin();
  if (!sb) return "indisponivel";
  const { data, error } = await sb.from("chaves_api").select("id, usuario_id").eq("hash", resumo).is("revogada_em", null).maybeSingle();
  if (error) return "indisponivel";
  const achada = data ? { id: data.id as string, usuario: data.usuario_id as string } : null;
  if (memoria.size > 5_000) memoria.clear();
  memoria.set(resumo, { quando: Date.now(), chave: achada });
  return achada;
}

/** Esquece uma chave na memória (logo depois de revogar, nesta instância). */
export function esquecerChave(resumo: string) {
  memoria.delete(resumo);
}

export function contarUso(chave: ChaveConferida, rota: string, ok: boolean) {
  const sb = admin();
  if (!sb) return;
  after(async () => {
    try {
      await sb.rpc("contar_uso_api", { p_chave: chave.id, p_rota: rota, p_ok: ok });
    } catch {
      /* métrica nunca derruba a API */
    }
  });
}
