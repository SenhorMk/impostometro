import { clienteDoToken, tokenDoPedido } from "@/lib/agentes-oauth";
import { registrarChaveApi } from "@/lib/auditoria";
import { gerarChave, prefixoDaChave, resumoDaChave, validarNomeDaChave } from "@/lib/chaves-api";
import { esquecerChave } from "@/lib/chaves-api-servidor";
import { CorpoInvalido, dentroDoLimite, lerJson, muitosPedidos } from "@/lib/limite";
import { admin, usuarioDoPedido } from "@/lib/supabase-servidor";

/**
 * Chaves da API (T68), pela tela Minha conta > Desenvolvedor.
 *  POST   { nome }  → cria e devolve a chave INTEIRA uma única vez (o banco guarda só o sha-256);
 *  DELETE ?id=...   → revoga (para de funcionar em até 1 minuto).
 * Listar e ver o uso a tela faz direto no banco (RLS: só as linhas da própria conta).
 * Só a própria pessoa, com a sessão do site: token de assistente de IA é recusado.
 */
async function quem(request: Request) {
  const token = tokenDoPedido(request);
  if (!token) return { erro: Response.json({ erro: "Entre na conta." }, { status: 401 }) };
  if (clienteDoToken(token)) return { erro: Response.json({ erro: "Assistente de IA não cria nem revoga chaves." }, { status: 403 }) };
  const usuario = await usuarioDoPedido(request);
  const sb = admin();
  if (!usuario) return { erro: Response.json({ erro: "Entre na conta." }, { status: 401 }) };
  if (!sb) return { erro: Response.json({ erro: "Indisponível agora." }, { status: 503 }) };
  if (!dentroDoLimite(`chaves:${usuario.id}`, 20)) return { erro: muitosPedidos() };
  return { usuario, sb };
}

export async function POST(request: Request) {
  const q = await quem(request);
  if ("erro" in q) return q.erro;
  let corpo: unknown;
  try {
    corpo = await lerJson(request, 2_048);
  } catch (e) {
    return Response.json({ erro: "Pedido inválido." }, { status: e instanceof CorpoInvalido ? e.status : 400 });
  }
  const nome = validarNomeDaChave((corpo as { nome?: unknown } | null)?.nome);
  if ("erro" in nome) return Response.json({ erro: nome.erro }, { status: 400 });
  const chave = gerarChave();
  const { data, error } = await q.sb
    .from("chaves_api")
    .insert({ usuario_id: q.usuario.id, nome: nome.nome, prefixo: prefixoDaChave(chave), hash: await resumoDaChave(chave) })
    .select("id, nome, prefixo, criada_em")
    .single();
  if (error) {
    const limite = /5 chaves/.test(error.message);
    return Response.json({ erro: limite ? error.message : "Não deu para criar a chave agora. Tente de novo." }, { status: limite ? 400 : 503 });
  }
  registrarChaveApi(request, q.usuario.id, "chave_api_criada");
  return Response.json({ ok: true, chave, registro: data }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const q = await quem(request);
  if ("erro" in q) return q.erro;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ erro: "Chave inválida." }, { status: 400 });
  const { data, error } = await q.sb
    .from("chaves_api")
    .update({ revogada_em: new Date().toISOString() })
    .eq("id", id)
    .eq("usuario_id", q.usuario.id)
    .is("revogada_em", null)
    .select("hash")
    .maybeSingle();
  if (error) return Response.json({ erro: "Não deu para revogar agora. Tente de novo." }, { status: 503 });
  if (!data) return Response.json({ erro: "Chave não encontrada ou já revogada." }, { status: 404 });
  esquecerChave(data.hash as string);
  registrarChaveApi(request, q.usuario.id, "chave_api_revogada");
  return Response.json({ ok: true });
}
