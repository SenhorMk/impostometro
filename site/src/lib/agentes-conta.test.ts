/**
 * T67: ferramentas privadas do conector com login, permissões e login (sem banco: fonte falsa).
 * Os números conferidos aqui são os mesmos que a calculadora (porte) devolve: as ferramentas só
 * somam e organizam o que foi calculado.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  apurarPeriodo,
  consultarNotasFiscais,
  gerarRelatorio,
  identificarDivergencias,
  importarXml,
  lerPeriodo,
  listarEmpresas,
  type ContextoConta,
  type FonteDaConta,
} from "./agentes-conta.ts";
import { FERRAMENTAS_DA_CONTA } from "./agentes-conta-ferramentas.ts";
import { cabecalhoAutenticacao, camposDoToken, clienteDoToken, metadadosDoRecurso, servidorDeAutorizacao, tokenDoPedido } from "./agentes-oauth.ts";
import { FERRAMENTAS_PRIVADAS, lerPermissoes, PERMISSOES_PADRAO, validarPermissoes, type Permissoes } from "./agentes-permissoes.ts";
import type { EmpresaSalva } from "./empresas.ts";
import { arquivosDaDemonstracao, EMPRESA_DEMONSTRACAO } from "./exemplos-nfe/demonstracao.ts";
import type { CalculoSalvo, DetalheXml, NovoCalculo } from "./historico.ts";
import type { AprovacaoSalva, NovaAprovacao } from "./aprovacoes.ts";

const MERCADINHO: EmpresaSalva = {
  id: "11111111-1111-4111-8111-111111111111",
  apelido: "Mercadinho",
  criado_em: "2026-12-01T10:00:00Z",
  uf: "SP",
  municipio: 3550308,
  regime: "regular",
  cnpj: EMPRESA_DEMONSTRACAO.cnpj,
  razao_social: "Mercadinho Exemplo",
};
const OFICINA: EmpresaSalva = { ...MERCADINHO, id: "22222222-2222-4222-8222-222222222222", apelido: "Oficina", cnpj: "11222333000181" };

/** Fonte falsa: guarda na memória o que importar_xml mandar guardar. */
function fonteFalsa() {
  const guardados: (CalculoSalvo & { detalhe: DetalheXml | null })[] = [];
  const pedidos: (AprovacaoSalva & { dados: unknown })[] = [];
  const fonte: FonteDaConta = {
    empresas: async () => [MERCADINHO, OFICINA],
    calculosXml: async () => guardados.map((g) => ({ ...g, detalhe: undefined }) as unknown as CalculoSalvo).reverse(),
    detalhes: async (ids) => new Map(guardados.filter((g) => ids.includes(g.id)).map((g) => [g.id, g.detalhe])),
    guardar: async (novo: NovoCalculo) => {
      const id = `00000000-0000-4000-8000-00000000000${guardados.length + 1}`;
      guardados.push({ ...novo, id, criado_em: `2026-12-10T12:0${guardados.length}:00Z`, detalhe: novo.detalhe as DetalheXml | null });
      return { id };
    },
    aprovacoes: async () => [...pedidos].reverse(),
    pedirAprovacao: async (nova: NovaAprovacao) => {
      const id = `aaaaaaaa-0000-4000-8000-00000000000${pedidos.length + 1}`;
      const vence_em = "2027-02-17T12:00:00Z";
      pedidos.push({ id, acao: nova.acao, resumo: nova.resumo, situacao: "pendente", empresa_id: nova.empresa_id, assistente: "teste", motivo: null, criada_em: "2027-02-10T12:00:00Z", vence_em, decidida_em: null, dados: nova.dados });
      return { id, vence_em };
    },
  };
  return { fonte, guardados, pedidos };
}

const LIBERADO = { status: 200, situacao: "teste", limiteNotas: 50, mensagem: "" };
const ctxCom = (fonte: FonteDaConta, permissoes: Partial<Permissoes> = {}, acesso = LIBERADO): ContextoConta => ({
  fonte,
  permissoes: { ...PERMISSOES_PADRAO, ...permissoes },
  acessoImportacao: async () => acesso,
  agora: new Date("2027-02-10T12:00:00Z"),
});
const arquivos = () => arquivosDaDemonstracao().map((a) => ({ nome: a.nome, xml: a.texto }));

test("conta: importar_xml só calcula por padrão e não guarda nada", async () => {
  const { fonte, guardados } = fonteFalsa();
  const r = await importarXml({ arquivos: arquivos(), empresa: "Mercadinho" }, ctxCom(fonte));
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(guardados.length, 0);
  assert.equal(r.guardado, null);
  assert.ok(r.notas.length >= 4, "notas válidas da demonstração calculadas");
  assert.ok(r.foraDoCalculo.some((f) => /cancel/i.test(f.motivo)), "a cancelada sai da soma com o motivo");
  // Totais = soma das notas (nada inventado).
  assert.equal(r.totais.cbsCentavos, r.notas.reduce((s, n) => s + n.cbsCentavos, 0));
  assert.ok(r.transparencia.calculadoraOficial.versao);
});

test("conta: importar_xml com guardar precisa da permissão da conta", async () => {
  const { fonte, guardados } = fonteFalsa();
  const negado = await importarXml({ arquivos: arquivos(), empresa: "Mercadinho", guardar: true }, ctxCom(fonte));
  assert.equal(negado.ok, false);
  if (!negado.ok) assert.equal(negado.erro.codigo, "GUARDAR_DESLIGADO");
  assert.equal(guardados.length, 0);

  const ok = await importarXml({ arquivos: arquivos(), empresa: "Mercadinho", guardar: true }, ctxCom(fonte, { guardar: true }));
  assert.equal(ok.ok, true);
  assert.equal(guardados.length, 1);
  assert.equal(guardados[0].empresa_id, MERCADINHO.id);
  assert.match(guardados[0].titulo, /^Assistente de IA · /);
});

test("conta: importar_xml respeita a regra de importação e os limites", async () => {
  const { fonte } = fonteFalsa();
  const fechado = await importarXml({ arquivos: arquivos() }, ctxCom(fonte, {}, { status: 402, situacao: "assinar", limiteNotas: 0, mensagem: "Assine para importar." }));
  assert.equal(fechado.ok, false);
  const bomba = await importarXml({ arquivos: [{ xml: '<!DOCTYPE x [<!ENTITY a "a">]><x/>' }] }, ctxCom(fonte));
  assert.equal(bomba.ok, false);
  if (!bomba.ok) assert.equal(bomba.erro.codigo, "XML_RECUSADO");
  const muitos = await importarXml({ arquivos: Array.from({ length: 21 }, () => ({ xml: "<a/>" })) }, ctxCom(fonte));
  assert.equal(muitos.ok, false);
  const desligada = await importarXml({ arquivos: arquivos() }, ctxCom(fonte, { ferramentas: { ...PERMISSOES_PADRAO.ferramentas, importar_xml: false } }));
  assert.equal(desligada.ok, false);
  if (!desligada.ok) assert.equal(desligada.erro.codigo, "FERRAMENTA_DESLIGADA");
});

async function contaComJaneiro() {
  const f = fonteFalsa();
  await importarXml({ arquivos: arquivos(), empresa: "Mercadinho", guardar: true }, ctxCom(f.fonte, { guardar: true }));
  return f;
}

test("conta: consultar, apurar e relatório leem o que foi guardado, com os mesmos centavos", async () => {
  const { fonte, guardados } = await contaComJaneiro();
  const ctx = ctxCom(fonte);
  const notas = await consultarNotasFiscais({ mes: "2027-01" }, ctx);
  assert.equal(notas.ok, true);
  if (!notas.ok) return;
  assert.equal(notas.total, guardados[0].detalhe!.notas.length);
  assert.equal(notas.notas[0].empresa, "Mercadinho");

  const apuracao = await apurarPeriodo({ mes: "2027-01", empresa: "mercadinho" }, ctx);
  assert.equal(apuracao.ok, true);
  if (!apuracao.ok) return;
  assert.equal(apuracao.total.cbsCentavos, guardados[0].cbs_centavos);
  assert.equal(apuracao.total.ibsCentavos, guardados[0].ibs_centavos);

  const vazio = await apurarPeriodo({ mes: "2027-01", empresa: "Oficina" }, ctx);
  assert.equal(vazio.ok, true);
  if (vazio.ok) assert.equal(vazio.total.notas, 0);

  const rel = await gerarRelatorio({ mes: "2027-01" }, ctx);
  assert.equal(rel.ok, true);
  if (rel.ok) assert.match(rel.planilha.conteudo ?? "", /Painel de janeiro de 2027/);
});

test("conta: empresa não liberada some de todas as ferramentas", async () => {
  const { fonte } = await contaComJaneiro();
  const ctx = ctxCom(fonte, { empresas: [OFICINA.id] });
  const lista = await listarEmpresas({}, ctx);
  assert.equal(lista.ok, true);
  if (lista.ok) assert.deepEqual(lista.empresas.map((e) => e.nome), ["Oficina"]);
  const notas = await consultarNotasFiscais({ mes: "2027-01" }, ctx);
  assert.equal(notas.ok && notas.total, 0);
  const pedida = await apurarPeriodo({ mes: "2027-01", empresa: "Mercadinho" }, ctx);
  assert.equal(pedida.ok, false);
});

test("conta: identificar_divergencias aponta item não calculado e nota cancelada, sem mudar nada", async () => {
  const { fonte, guardados } = await contaComJaneiro();
  const antes = JSON.stringify(guardados);
  const r = await identificarDivergencias({ mes: "2027-01" }, ctxCom(fonte));
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const tipos = r.achados.map((a) => a.tipo);
  assert.ok(tipos.includes("item_nao_calculado"), `achados: ${tipos.join(", ")}`);
  assert.ok(tipos.includes("nota_fora"));
  assert.equal(JSON.stringify(guardados), antes);
});

test("conta: período e permissões são validados", () => {
  assert.deepEqual(lerPeriodo({ mes: "2027-03" }), { de: "2027-03-01", ate: "2027-03-31", rotulo: "março de 2027", mes: "2027-03" });
  assert.equal(lerPeriodo({}), null);
  assert.equal((lerPeriodo({ mes: "2027-13" }) as { ok: boolean }).ok, false);
  assert.equal((lerPeriodo({ de: "2027-05-01", ate: "2027-04-01" }) as { ok: boolean }).ok, false);

  assert.deepEqual(lerPermissoes(null), PERMISSOES_PADRAO);
  assert.equal(lerPermissoes({ assistentes_ia: { guardar: "sim" } }).guardar, false, "só true de verdade liga guardar");
  assert.equal(lerPermissoes({ assistentes_ia: { empresas: ["x"] } }).empresas, "todas", "lista estranha volta ao padrão");
  const ferramentas = Object.fromEntries(FERRAMENTAS_PRIVADAS.map((f) => [f, true]));
  const ok = validarPermissoes({ ferramentas, guardar: true, empresas: [MERCADINHO.id] });
  assert.ok(!("erro" in ok));
  assert.ok("erro" in validarPermissoes({ ferramentas: { ...ferramentas, apagar_tudo: true }, guardar: false, empresas: "todas" }));
  assert.ok("erro" in validarPermissoes({ ferramentas, empresas: "todas" }));
});

test("conta: catálogo tem as 10 ferramentas privadas e só importar_xml e pedir_aprovacao escrevem", () => {
  assert.equal(FERRAMENTAS_DA_CONTA.length, 10);
  assert.deepEqual(FERRAMENTAS_DA_CONTA.map((f) => f.nome).sort(), [...FERRAMENTAS_PRIVADAS].sort());
  assert.deepEqual(FERRAMENTAS_DA_CONTA.filter((f) => !f.somenteLeitura).map((f) => f.nome), ["importar_xml", "pedir_aprovacao"]);
});

test("login: metadados do recurso, token e cabeçalho 401", () => {
  const env = { NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co" };
  assert.equal(servidorDeAutorizacao(env), "https://abcdefgh.supabase.co/auth/v1");
  assert.equal(servidorDeAutorizacao({ NEXT_PUBLIC_SUPABASE_URL: "https://malicioso.com" }), null);
  const m = metadadosDoRecurso(env);
  assert.match(m.resource, /\/api\/mcp\/conta$/);
  assert.deepEqual(m.authorization_servers, ["https://abcdefgh.supabase.co/auth/v1"]);

  const corpo = Buffer.from(JSON.stringify({ sub: "u1", client_id: "c-123", role: "authenticated" })).toString("base64url");
  const token = `eyJhbGciOiJIUzI1NiJ9.${corpo}.assinatura`;
  assert.equal(tokenDoPedido(new Request("https://x", { headers: { Authorization: `Bearer ${token}` } })), token);
  assert.equal(tokenDoPedido(new Request("https://x", { headers: { Authorization: "Basic abc" } })), null);
  assert.equal(camposDoToken(token)?.sub, "u1");
  assert.equal(clienteDoToken(token), "c-123");
  const semCliente = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from('{"sub":"u1"}').toString("base64url")}.x`;
  assert.equal(clienteDoToken(semCliente), null, "sessão do site não é token de assistente");

  assert.match(cabecalhoAutenticacao(), /^Bearer resource_metadata="https:\/\/[^"]+\/\.well-known\/oauth-protected-resource\/api\/mcp\/conta"/);
  assert.match(cabecalhoAutenticacao({ codigo: "invalid_token", mensagem: "venceu" }), /error="invalid_token"/);
});
