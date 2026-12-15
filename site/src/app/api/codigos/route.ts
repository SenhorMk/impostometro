import { buscarCodigos, buscarCodigosParecidos, especiaisPorCodigo } from "@/lib/codigos";
import { registrarBloqueio } from "@/lib/auditoria";
import { limitarPorIp } from "@/lib/limite";

/**
 * GET /api/codigos?q=pao de queijo  →  [{ tipo, codigo, descricao, especiais, parecido? }]
 * Busca nas tabelas oficiais de NCM e NBS (T10). Também aceita o código: ?q=6109
 * Sem resultado exato, devolve os parecidos (parte das palavras), marcados com parecido: true (T73).
 *
 * GET /api/codigos?codigos=61091000,10063011  →  { "61091000": { descricao, especiais }, ... }
 * Classificações especiais possíveis de cada código exato (importação de XML, T17).
 * Código que não existe nas tabelas oficiais volta como null.
 */
export async function GET(request: Request) {
  const limite = limitarPorIp(request, "codigos", 120);
  if (limite) {
    registrarBloqueio(request, "limite_de_pedidos", "codigos");
    return limite;
  }
  const params = new URL(request.url).searchParams;
  const lista = params.get("codigos");
  if (lista !== null) {
    const codigos = [...new Set(lista.slice(0, 6_000).split(",").filter((c) => /^\d{8,9}$/.test(c)))].slice(0, 500);
    return Response.json(especiaisPorCodigo(codigos), { headers: { "Cache-Control": "public, max-age=3600" } });
  }
  const q = (params.get("q") ?? "").slice(0, 80);
  if (q.trim().length < 2) return Response.json([]);
  const exatos = buscarCodigos(q);
  const achados = exatos.length > 0 ? exatos : buscarCodigosParecidos(q);
  return Response.json(achados, { headers: { "Cache-Control": "public, max-age=3600" } });
}
