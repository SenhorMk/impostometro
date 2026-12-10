/**
 * Porta de entrada das rotas /api/v1 (T68): limite de pedidos e, se vier, a chave de API.
 *
 * - Sem chave: limite por IP (LIMITES_API), como desde o T65. Nada é gravado.
 * - Com chave válida: limite por chave (LIMITES_COM_CHAVE, 10x) e o pedido é contado no uso do
 *   dia da chave (só rota e se deu certo; nunca o conteúdo).
 * - Chave mandada mas errada ou revogada: 401 (melhor avisar do que cair calado no limite por IP).
 */
import { chaveDoPedido } from "./chaves-api.ts";
import { conferirChave, contarUso, type ChaveConferida } from "./chaves-api-servidor.ts";
import { erroDeChave, LIMITES_API, LIMITES_COM_CHAVE, limitar, CORS_API, respostaOk, responder } from "./agentes-http.ts";
import { dentroDoLimite } from "./limite.ts";

type Grupo = keyof typeof LIMITES_API;
export type Acesso = { resposta: Response } | { responder: (dados: unknown, cache?: "nenhum" | "uma-hora") => Response; chave: ChaveConferida | null };

export async function controlar(request: Request, grupo: Grupo, rota: string): Promise<Acesso> {
  const enviada = chaveDoPedido(request);
  if (enviada === null) {
    const limite = limitar(request, grupo);
    if (limite) return { resposta: limite };
    return { responder: (dados, cache) => responder(dados, cache), chave: null };
  }
  // Antes de ir ao banco, o limite por IP segura quem tenta adivinhar chaves.
  const porIp = limitar(request, grupo);
  if (enviada === "invalida") return { resposta: porIp ?? erroDeChave(401, "CHAVE_INVALIDA", "A chave de API não está no formato certo (cr_ e 40 caracteres).") };
  const chave = await conferirChave(enviada);
  if (chave === "indisponivel") return { resposta: erroDeChave(503, "CHAVES_INDISPONIVEIS", "Não deu para conferir a chave agora. Tente de novo em instantes.") };
  if (!chave) return { resposta: porIp ?? erroDeChave(401, "CHAVE_INVALIDA", "Chave de API não encontrada ou revogada. Crie outra em Minha conta > Desenvolvedor.") };
  const limite = LIMITES_COM_CHAVE[grupo];
  if (!dentroDoLimite(`api-v1-chave:${grupo}:${chave.id}`, limite)) {
    contarUso(chave, rota, false);
    return {
      resposta: Response.json(
        { ok: false, erro: { codigo: "MUITOS_PEDIDOS", mensagem: `Passou de ${limite} pedidos por minuto nesta chave. Espere um minuto.` } },
        { status: 429, headers: { ...CORS_API, "Retry-After": "60", "Cache-Control": "no-store", "X-Limite-Por-Minuto": String(limite) } },
      ),
    };
  }
  return {
    chave,
    responder: (dados, cache) => {
      contarUso(chave, rota, respostaOk(dados));
      return responder(dados, cache, { limite });
    },
  };
}
