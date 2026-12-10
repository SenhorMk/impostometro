import { clienteDoToken, tokenDoPedido } from "@/lib/agentes-oauth";
import { dadosValidos, lerDecisao, situacaoAgora, type Acao, type AprovacaoSalva } from "@/lib/aprovacoes";
import { registrarAprovacao } from "@/lib/auditoria";
import { CorpoInvalido, dentroDoLimite, lerJson, muitosPedidos } from "@/lib/limite";
import { admin, usuarioDoPedido } from "@/lib/supabase-servidor";

/**
 * Aprovação humana (T69): a pessoa aprova ou recusa um pedido do assistente de IA, na tela
 * Minha conta > Pendências e aprovações.
 *  POST { id, decisao: "aprovar" | "recusar" }
 * Só a própria pessoa, com a sessão do site: token de assistente de IA é recusado (o assistente
 * não pode aprovar o próprio pedido). A ação é feita aqui, com a chave secreta e o dono fixo.
 * Depois de decidir, os dados do pedido são apagados (fica só o resumo).
 */
export async function POST(request: Request) {
  const token = tokenDoPedido(request);
  if (!token) return Response.json({ erro: "Entre na conta." }, { status: 401 });
  if (clienteDoToken(token)) return Response.json({ erro: "Só você aprova, pelo site. O assistente de IA não decide os próprios pedidos." }, { status: 403 });
  const usuario = await usuarioDoPedido(request);
  if (!usuario) return Response.json({ erro: "Entre na conta." }, { status: 401 });
  const sb = admin();
  if (!sb) return Response.json({ erro: "Indisponível agora." }, { status: 503 });
  if (!dentroDoLimite(`aprovacoes:${usuario.id}`, 30)) return muitosPedidos();

  let corpo: unknown;
  try {
    corpo = await lerJson(request, 1_024);
  } catch (e) {
    return Response.json({ erro: "Pedido inválido." }, { status: e instanceof CorpoInvalido ? e.status : 400 });
  }
  const pedido = lerDecisao(corpo);
  if ("erro" in pedido) return Response.json({ erro: pedido.erro }, { status: 400 });

  const { data, error } = await sb
    .from("aprovacoes_assistente")
    .select("id, acao, situacao, vence_em, empresa_id, dados")
    .eq("id", pedido.id)
    .eq("usuario_id", usuario.id)
    .maybeSingle();
  if (error) return Response.json({ erro: "Não deu para ler o pedido agora. Tente de novo." }, { status: 503 });
  if (!data) return Response.json({ erro: "Pedido não encontrado." }, { status: 404 });
  const linha = data as Pick<AprovacaoSalva, "id" | "acao" | "situacao" | "vence_em" | "empresa_id"> & { dados: unknown };
  const agora = situacaoAgora(linha);
  if (agora !== "pendente") return Response.json({ erro: agora === "vencida" ? "Este pedido venceu. Peça de novo ao assistente." : "Este pedido já foi decidido." }, { status: 409 });

  // Marca como decidido ANTES de fazer a ação (só um clique vale, mesmo com dois cliques rápidos).
  const decidida_em = new Date().toISOString();
  const situacaoNova = pedido.decisao === "recusar" ? "recusada" : "aprovada";
  const { data: marcado, error: erroMarcar } = await sb
    .from("aprovacoes_assistente")
    .update({ situacao: situacaoNova, decidida_em, dados: {} })
    .eq("id", linha.id)
    .eq("usuario_id", usuario.id)
    .eq("situacao", "pendente")
    .select("id")
    .maybeSingle();
  if (erroMarcar) return Response.json({ erro: "Não deu para registrar a decisão agora. Tente de novo." }, { status: 503 });
  if (!marcado) return Response.json({ erro: "Este pedido já foi decidido." }, { status: 409 });

  if (pedido.decisao === "recusar") {
    registrarAprovacao(request, usuario.id, linha.acao, "recusada");
    return Response.json({ ok: true, situacao: "recusada" });
  }

  const falhou = async (motivo: string) => {
    await sb.from("aprovacoes_assistente").update({ situacao: "falhou", motivo }).eq("id", linha.id).eq("usuario_id", usuario.id);
    registrarAprovacao(request, usuario.id, linha.acao, "falhou");
    return Response.json({ erro: motivo }, { status: 409 });
  };
  const resultado = await executar(sb, usuario.id, linha.acao, linha.empresa_id, linha.dados);
  if ("erro" in resultado) return falhou(resultado.erro);
  registrarAprovacao(request, usuario.id, linha.acao, "aprovada");
  return Response.json({ ok: true, situacao: "aprovada", ...resultado });
}

type Admin = NonNullable<ReturnType<typeof admin>>;

const COLUNAS_NOVO_CALCULO = [
  "titulo",
  "base_centavos",
  "cbs_centavos",
  "ibs_centavos",
  "itens_calculados",
  "itens_com_erro",
  "versao_motor",
  "versao_tabela_motor",
  "versao_tabela_aliquotas",
  "periodo_inicio",
  "periodo_fim",
  "detalhe",
] as const;

async function executar(sb: Admin, usuarioId: string, acao: Acao, empresaId: string | null, dados: unknown): Promise<{ calculoId?: string } | { erro: string }> {
  if (!dadosValidos(acao, dados)) return { erro: "O pedido está incompleto. Peça de novo ao assistente." };
  const d = dados as Record<string, unknown>;
  if (acao === "apagar_calculo") {
    const { data, error } = await sb.from("calculos").delete().eq("id", d.calculoId as string).eq("usuario_id", usuarioId).select("id").maybeSingle();
    if (error) return { erro: "Não deu para apagar agora. Nada foi mudado." };
    if (!data) return { erro: "O cálculo não existe mais (talvez já tenha sido apagado)." };
    return {};
  }
  // guardar_importacao: confere que a empresa ainda é da pessoa e grava com o dono fixo.
  if (empresaId) {
    const { data } = await sb.from("empresas").select("id").eq("id", empresaId).eq("usuario_id", usuarioId).maybeSingle();
    if (!data) return { erro: "A empresa do pedido não existe mais na sua conta." };
  }
  // Só as colunas do histórico (o pedido foi montado pelo próprio servidor, mas conferimos de novo).
  const bruto = d.novo as Record<string, unknown>;
  const novo: Record<string, unknown> = Object.fromEntries(COLUNAS_NOVO_CALCULO.filter((c) => c in bruto).map((c) => [c, bruto[c]]));
  Object.assign(novo, { origem: "xml", empresa_id: empresaId, usuario_id: usuarioId });
  const { data, error } = await sb.from("calculos").insert(novo).select("id").single();
  if (error) return { erro: /2\.000 cálculos/.test(error.message) ? "O histórico chegou a 2.000 cálculos. Apague alguns antigos e peça de novo." : "Não deu para guardar agora. Nada foi mudado." };
  return { calculoId: (data as { id: string }).id };
}
