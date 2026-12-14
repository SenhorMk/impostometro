import { after } from "next/server";
import { registrarBloqueio } from "@/lib/auditoria";
import { buscarOficiais, VERSAO_TABELA_OFICIAL } from "@/lib/busca-oficial";
import { buscarAtividades } from "@/lib/busca";
import { buscarCodigos } from "@/lib/codigos";
import { registrarBuscaSemResultado } from "@/lib/registro-buscas";
import { dataDoCalculo } from "@/lib/motor";
import type { RespostaBuscaOficial } from "@/lib/busca-oficial-tipos";
import { dentroDoLimite, ipDoPedido, limitarPorIp } from "@/lib/limite";

/** Busca somente no servidor; o banco oficial não entra no JavaScript do formulário. */
export function GET(request: Request) {
  // Segurança: a busca roda a cada letra digitada, então o limite é folgado.
  const limite = limitarPorIp(request, "busca-oficial", 120);
  if (limite) {
    registrarBloqueio(request, "limite_de_pedidos", "busca-oficial");
    return limite;
  }
  const parametros = new URL(request.url).searchParams;
  const q = parametros.get("q")?.trim() ?? "";
  // A tela só pede o registro depois que a pessoa para de digitar (registrar=1); antes, cada
  // pedaço de palavra virava uma "busca sem resultado" e escondia os pedidos reais.
  const registrar = parametros.get("registrar") === "1";
  if (q.length < 2 || q.length > 120) {
    return Response.json({ mensagem: "Digite de 2 a 120 caracteres para buscar." }, { status: 400 });
  }
  const data = dataDoCalculo();
  const resposta: RespostaBuscaOficial = {
    resultados: buscarOficiais(q, data),
    data,
    versaoTabela: VERSAO_TABELA_OFICIAL,
  };
  // Só registra quando nada achou nada: dicionário, nomes de NCM/NBS (T10, PR #5) e classificações.
  // Segurança: no máximo 20 registros por IP a cada hora, para ninguém encher a tabela.
  if (
    registrar &&
    resposta.resultados.length === 0 &&
    buscarAtividades(q).length === 0 &&
    buscarCodigos(q, 1).length === 0 &&
    dentroDoLimite(`registro-busca:${ipDoPedido(request)}`, 20, 3_600_000)
  ) {
    after(async () => {
      await registrarBuscaSemResultado(q, VERSAO_TABELA_OFICIAL, data);
    });
  }
  return Response.json(resposta, { headers: { "Cache-Control": "no-store" } });
}
