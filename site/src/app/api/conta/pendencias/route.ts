import { acompanharPendencias } from "@/lib/agentes-conta";
import { fonteDaConta } from "@/lib/agentes-conta-servidor";
import { clienteDoToken, tokenDoPedido } from "@/lib/agentes-oauth";
import { PERMISSOES_PADRAO } from "@/lib/agentes-permissoes";
import { dentroDoLimite, muitosPedidos } from "@/lib/limite";
import { usuarioDoPedido } from "@/lib/supabase-servidor";

/**
 * Pendências da conta (T69) para a tela Minha conta > Pendências e aprovações. É a MESMA lista
 * que o assistente de IA recebe em acompanhar_pendencias (uma regra só, em agentes-conta.ts),
 * lida com a sessão da pessoa (RLS: só as linhas dela). Nada é gravado.
 */
export async function GET(request: Request) {
  const token = tokenDoPedido(request);
  if (!token) return Response.json({ erro: "Entre na conta." }, { status: 401 });
  if (clienteDoToken(token)) return Response.json({ erro: "Assistentes usam a ferramenta acompanhar_pendencias do conector." }, { status: 403 });
  const usuario = await usuarioDoPedido(request);
  if (!usuario) return Response.json({ erro: "Entre na conta." }, { status: 401 });
  if (!dentroDoLimite(`pendencias:${usuario.id}`, 20)) return muitosPedidos();

  // A própria pessoa vê tudo: todas as ferramentas e todas as empresas.
  const permissoes = { ...PERMISSOES_PADRAO, ferramentas: { ...PERMISSOES_PADRAO.ferramentas }, empresas: "todas" as const };
  const ctx = {
    fonte: fonteDaConta({ ok: true, usuario, token, clienteId: "", permissoes }),
    permissoes,
    acessoImportacao: async () => ({ status: 403, situacao: "nao_usado", limiteNotas: 0, mensagem: "" }),
  };
  try {
    const r = await acompanharPendencias({}, ctx);
    return Response.json(r, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ erro: "Não deu para montar as pendências agora. Tente de novo em instantes." }, { status: 503 });
  }
}
