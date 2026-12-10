/**
 * Registro de atividades no SERVIDOR (T48, trilha de auditoria). Explicação em docs/auditoria.md.
 *
 * O banco já registra sozinho (por gatilhos) login, saída, senha, e-mail, termos, empresa,
 * histórico e assinatura. Aqui ficam só as coisas que o banco não vê:
 *  - importação de notas feita com a conta aberta (quantas notas e itens; nunca os valores);
 *  - bloqueios: limite de pedidos, importação negada, aviso falso ou sem token no webhook.
 *
 * Regras:
 *  - nunca atrapalha a resposta: grava depois de responder (after) e ignora qualquer erro;
 *  - nada de dado pessoal no detalhe; o IP é mascarado no banco (189.40.12.0/24);
 *  - bloqueios repetidos do mesmo IP viram 1 registro a cada 10 minutos (por instância), e o
 *    banco tem teto diário, para um ataque não encher a tabela.
 */
import { after } from "next/server";
import { dentroDoLimite, ipDoPedido } from "./limite.ts";
import { admin } from "./supabase-servidor.ts";

type Detalhe = Record<string, string | number | boolean | null>;

function gravar(p: { usuario: string | null; tipo: string; detalhe?: Detalhe; ip?: string | null; resultado?: "ok" | "negado" | "erro"; origem?: "conta" | "servidor" | "asaas" }) {
  const sb = admin();
  if (!sb) return;
  const ip = p.ip && p.ip !== "local" ? p.ip : null;
  after(async () => {
    try {
      await sb.rpc("registrar_atividade", {
        usuario: p.usuario,
        tipo: p.tipo,
        detalhe: p.detalhe ?? {},
        ip,
        resultado: p.resultado ?? "ok",
        origem: p.origem ?? "servidor",
      });
    } catch {
      /* registro nunca derruba o site */
    }
  });
}

/** Importação de notas com a conta aberta. Sem conta (prévia), não há de quem registrar. */
export function registrarImportacao(request: Request, usuarioId: string, notas: number, itens: number, situacao: string) {
  gravar({ usuario: usuarioId, tipo: "importacao", detalhe: { notas, itens, situacao }, ip: ipDoPedido(request) });
}

/**
 * Um pedido barrado. `motivo` curto e sem dado pessoal (ex.: "limite_de_pedidos", "assinatura_necessaria").
 * `usuarioId` só quando a pessoa estava logada.
 */
export function registrarBloqueio(request: Request, motivo: string, rota: string, usuarioId: string | null = null, origem: "servidor" | "asaas" = "servidor") {
  const ip = ipDoPedido(request);
  if (!dentroDoLimite(`auditoria:${motivo}:${rota}:${usuarioId ?? ip}`, 1, 600_000)) return;
  gravar({ usuario: usuarioId, tipo: "bloqueio", detalhe: { motivo, rota }, ip, resultado: "negado", origem });
}

/**
 * T67: um assistente de IA usou uma ferramenta privada da conta. Guarda só o nome da ferramenta,
 * o assistente (id do cliente OAuth, não é dado pessoal) e se deu certo; nunca o que foi perguntado
 * nem os números. Vira "Assistente de IA usou a conta" no registro de atividades da pessoa.
 */
export function registrarAssistente(request: Request, usuarioId: string, ferramenta: string, clienteId: string, resultado: "ok" | "negado" | "erro") {
  gravar({
    usuario: usuarioId,
    tipo: "assistente_ia",
    detalhe: { ferramenta: ferramenta.slice(0, 40), cliente: clienteId.slice(0, 64) },
    ip: ipDoPedido(request),
    resultado,
  });
}

/** T67: a pessoa mudou as permissões dos assistentes de IA (só o que ficou ligado, sem ids de empresa). */
export function registrarPermissoesAssistentes(request: Request, usuarioId: string, ligadas: number, guardar: boolean, todasAsEmpresas: boolean) {
  gravar({ usuario: usuarioId, tipo: "assistente_permissoes", detalhe: { ligadas, guardar, todas_as_empresas: todasAsEmpresas }, ip: ipDoPedido(request), origem: "conta" });
}

/** T68: chave de API criada ou revogada (nunca a chave nem o nome dela). */
export function registrarChaveApi(request: Request, usuarioId: string, tipo: "chave_api_criada" | "chave_api_revogada") {
  gravar({ usuario: usuarioId, tipo, ip: ipDoPedido(request), origem: "conta" });
}

/** T69: a pessoa aprovou ou recusou um pedido do assistente de IA (só a ação, sem o conteúdo). */
export function registrarAprovacao(request: Request, usuarioId: string, acao: string, decisao: "aprovada" | "recusada" | "falhou") {
  gravar({
    usuario: usuarioId,
    tipo: decisao === "recusada" ? "aprovacao_recusada" : "aprovacao_aprovada",
    detalhe: { acao },
    ip: ipDoPedido(request),
    resultado: decisao === "falhou" ? "erro" : "ok",
    origem: "conta",
  });
}
