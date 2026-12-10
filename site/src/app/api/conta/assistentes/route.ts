import { clienteDoToken, tokenDoPedido } from "@/lib/agentes-oauth";
import { CHAVE_METADADOS, FERRAMENTAS_PRIVADAS, validarPermissoes } from "@/lib/agentes-permissoes";
import { registrarPermissoesAssistentes } from "@/lib/auditoria";
import { CorpoInvalido, dentroDoLimite, lerJson, muitosPedidos } from "@/lib/limite";
import { admin, usuarioDoPedido } from "@/lib/supabase-servidor";

/**
 * PUT /api/conta/assistentes (T67): a pessoa muda, na tela da conta, o que os assistentes de IA
 * podem fazer (ferramentas, empresas, guardar no histórico).
 *
 * As permissões ficam no app_metadata do Supabase, que só a chave secreta escreve. Por isso esta
 * rota existe: confere que é a PRÓPRIA pessoa (sessão do site) e recusa token de assistente, para
 * nenhum assistente conseguir aumentar as próprias permissões.
 */
export async function PUT(request: Request) {
  const token = tokenDoPedido(request);
  if (!token) return Response.json({ erro: "Entre na conta." }, { status: 401 });
  if (clienteDoToken(token)) return Response.json({ erro: "Assistente de IA não muda as próprias permissões. Só a pessoa, no site." }, { status: 403 });
  const usuario = await usuarioDoPedido(request);
  const sb = admin();
  if (!usuario) return Response.json({ erro: "Entre na conta." }, { status: 401 });
  if (!sb) return Response.json({ erro: "Indisponível agora. Tente mais tarde." }, { status: 503 });
  if (!dentroDoLimite(`assistentes:${usuario.id}`, 20)) return muitosPedidos();
  let corpo: unknown;
  try {
    corpo = await lerJson(request, 16_384);
  } catch (e) {
    return Response.json({ erro: "Pedido inválido." }, { status: e instanceof CorpoInvalido ? e.status : 400 });
  }
  const permissoes = validarPermissoes(corpo);
  if ("erro" in permissoes) return Response.json({ erro: permissoes.erro }, { status: 400 });
  // Empresas da lista precisam ser da própria conta.
  if (permissoes.empresas !== "todas" && permissoes.empresas.length > 0) {
    const { data, error } = await sb.from("empresas").select("id").eq("usuario_id", usuario.id).in("id", permissoes.empresas);
    if (error) return Response.json({ erro: "Não deu para conferir as empresas. Tente de novo." }, { status: 503 });
    if ((data ?? []).length !== permissoes.empresas.length) return Response.json({ erro: "Uma das empresas não é desta conta." }, { status: 400 });
  }
  const { error } = await sb.auth.admin.updateUserById(usuario.id, { app_metadata: { [CHAVE_METADADOS]: permissoes } });
  if (error) return Response.json({ erro: "Não deu para salvar agora. Tente de novo." }, { status: 503 });
  registrarPermissoesAssistentes(
    request,
    usuario.id,
    FERRAMENTAS_PRIVADAS.filter((f) => permissoes.ferramentas[f]).length,
    permissoes.guardar,
    permissoes.empresas === "todas",
  );
  return Response.json({ ok: true, permissoes });
}
