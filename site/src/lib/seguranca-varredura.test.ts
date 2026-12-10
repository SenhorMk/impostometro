/**
 * Varredura automática de segurança (revisão de segurança 3, dez/2026). Roda no `npm test` e na CI.
 *
 * Em vez de confiar que cada pessoa (ou agente) lembre das regras, estes testes leem o código e
 * os SQLs do repositório e QUEBRAM quando alguém esquece uma proteção:
 *  - banco: toda tabela com RLS ligada; toda função "security definer" com search_path fixo;
 *    dado de conta apagado junto com a conta; funções sensíveis recusam token de assistente;
 *  - rotas: corpo lido só com limite de tamanho; limite de pedidos em toda rota que trabalha;
 *    rotas da pessoa só com a sessão do site (nunca o token de um assistente de IA);
 *  - código: nada de eval, HTML cru só no lugar conhecido, nenhum .env no git.
 * Regra nova que precise de exceção? Adicione na lista de exceções com o motivo ao lado.
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("../..", import.meta.url));
const RAIZ = join(SITE, "..");
const MIGRACOES = join(RAIZ, "supabase", "migrations");

function arquivos(dir: string, filtro: (nome: string) => boolean): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho, filtro));
    else if (filtro(nome)) saida.push(caminho);
  }
  return saida.sort();
}

const sqls = readdirSync(MIGRACOES)
  .filter((n) => n.endsWith(".sql"))
  .sort()
  .map((n) => ({ nome: n, texto: readFileSync(join(MIGRACOES, n), "utf8").replace(/--[^\n]*/g, "") }));
const sqlTudo = sqls.map((s) => s.texto).join("\n");

// ---------------------------------------------------------------------------------------------
// Banco (supabase/migrations)
// ---------------------------------------------------------------------------------------------

test("banco: toda tabela do schema public tem RLS ligada", () => {
  const tabelas = new Set([...sqlTudo.matchAll(/create table (?:if not exists )?public\.([a-z_]+)/gi)].map((m) => m[1]));
  const comRls = new Set([...sqlTudo.matchAll(/alter table (?:if exists )?public\.([a-z_]+)\s+enable row level security/gi)].map((m) => m[1]));
  const semRls = [...tabelas].filter((t) => !comRls.has(t));
  assert.deepEqual(semRls, [], `tabelas sem RLS: ${semRls.join(", ")}`);
});

test("banco: toda função security definer fixa o search_path", () => {
  const faltando: string[] = [];
  for (const { nome, texto } of sqls) {
    for (const m of texto.matchAll(/create (?:or replace )?function ([a-z_.]+)\s*\([\s\S]*?\bas \$\$/gi)) {
      const cabecalho = m[0];
      if (/security definer/i.test(cabecalho) && !/set search_path\s*=\s*''/i.test(cabecalho)) faltando.push(`${nome}: ${m[1]}`);
    }
  }
  assert.deepEqual(faltando, [], `security definer sem "set search_path = ''": ${faltando.join("; ")}`);
});

test("banco: dado ligado à conta é apagado junto com ela (on delete cascade)", () => {
  const faltando = [...sqlTudo.matchAll(/^\s*([a-z_]+)\s+uuid[^,\n]*references auth\.users\s*\(id\)([^,\n]*)/gim)]
    .filter((m) => !/on delete (cascade|set null)/i.test(m[2]))
    .map((m) => m[1]);
  assert.deepEqual(faltando, [], `colunas que apontam para auth.users sem on delete cascade: ${faltando.join(", ")}`);
});

/** Última versão (a que vale) de uma função, olhando os SQLs em ordem. */
function ultimaDefinicao(funcao: string): string {
  const re = new RegExp(`create (?:or replace )?function public\\.${funcao}\\s*\\([\\s\\S]*?\\n\\$\\$;`, "gi");
  const achadas = [...sqlTudo.matchAll(re)].map((m) => m[0]);
  assert.ok(achadas.length > 0, `função ${funcao} não encontrada`);
  return achadas[achadas.length - 1];
}

test("banco: funções que só a pessoa pode chamar recusam token de assistente de IA", () => {
  for (const f of ["apagar_minha_conta", "aceitar_termos", "registrar_dados_baixados", "minha_conta_tem_senha"]) {
    assert.match(ultimaDefinicao(f), /e_assistente_de_ia\(\)/, `${f} precisa conferir public.e_assistente_de_ia()`);
  }
});

test("banco: tabelas gravadas só pelo servidor não aceitam insert/update/delete do navegador", () => {
  for (const t of ["chaves_api", "uso_api_diario", "aprovacoes_assistente"]) {
    assert.match(sqlTudo, new RegExp(`revoke insert, update, delete on public\\.${t} from anon, authenticated`, "i"), t);
  }
});

// ---------------------------------------------------------------------------------------------
// Rotas de API (site/src/app/**/route.ts)
// ---------------------------------------------------------------------------------------------

const rotas = arquivos(join(SITE, "src", "app"), (n) => n === "route.ts").map((caminho) => ({
  rota: "/" + relative(join(SITE, "src", "app"), caminho).replace(/\\/g, "/").replace(/\/route\.ts$/, ""),
  texto: readFileSync(caminho, "utf8"),
}));

test("rotas: o corpo do pedido só é lido com limite de tamanho (lerJson/lerCorpo)", () => {
  const cruas = rotas.filter((r) => /request\.(json|text|formData|arrayBuffer|blob)\(/.test(r.texto)).map((r) => r.rota);
  assert.deepEqual(cruas, [], `leem o corpo sem limite: ${cruas.join(", ")}`);
});

/** Rotas sem limite de pedidos próprio, e por quê. */
const SEM_LIMITE: Record<string, string> = {
  "/api/saude": "só responde 'ok', sem banco nem cálculo",
  "/api/municipios": "lista fixa com cache de 1 dia na CDN",
  "/api/v1/openapi.json": "documento fixo com cache",
  "/api/asaas/webhook": "exige o token do Asaas (tempo constante) e confere tudo no Asaas",
  "/.well-known/oauth-protected-resource": "metadados fixos",
  "/.well-known/oauth-protected-resource/api/mcp/conta": "metadados fixos",
};

test("rotas: toda rota que trabalha tem limite de pedidos por minuto", () => {
  const sem = rotas
    .filter((r) => !(r.rota in SEM_LIMITE))
    .filter((r) => !/dentroDoLimite|limitarPorIp|limitar\(|controlar\(|tratarMcp\(/.test(r.texto))
    .map((r) => r.rota);
  assert.deepEqual(sem, [], `rotas sem limite de pedidos: ${sem.join(", ")} (ponha o limite ou explique em SEM_LIMITE)`);
  for (const r of Object.keys(SEM_LIMITE)) assert.ok(rotas.some((x) => x.rota === r), `exceção ${r} não existe mais: tire da lista`);
});

test("rotas da pessoa usam só a sessão do site (token de assistente de IA é recusado)", () => {
  const daPessoa = rotas.filter((r) => r.rota.startsWith("/api/conta/") || r.rota === "/api/assinatura");
  assert.ok(daPessoa.length >= 5);
  for (const r of daPessoa) {
    assert.match(r.texto, /usuarioDoPedido\(/, `${r.rota} precisa usar usuarioDoPedido (que recusa token de assistente)`);
    assert.doesNotMatch(r.texto, /auth\.getUser\(/, `${r.rota} não deve conferir o token por conta própria`);
  }
});

test("só dois lugares conferem token no servidor: usuarioDoPedido e o conector com login", () => {
  const servidor = arquivos(join(SITE, "src"), (n) => n.endsWith(".ts") && !n.endsWith(".test.ts"))
    .filter((c) => /\.auth\.getUser\(\s*token/.test(readFileSync(c, "utf8")))
    .map((c) => relative(SITE, c).replace(/\\/g, "/"));
  assert.deepEqual(servidor, ["src/lib/agentes-oauth.ts", "src/lib/supabase-servidor.ts"]);
});

// ---------------------------------------------------------------------------------------------
// Código em geral
// ---------------------------------------------------------------------------------------------

const codigo = arquivos(join(SITE, "src"), (n) => /\.(ts|tsx)$/.test(n) && !n.endsWith(".test.ts")).map((c) => ({
  arquivo: relative(SITE, c).replace(/\\/g, "/"),
  texto: readFileSync(c, "utf8"),
}));

test("código: nada de eval nem new Function", () => {
  const achados = codigo.filter((c) => /\beval\(|new Function\(/.test(c.texto)).map((c) => c.arquivo);
  assert.deepEqual(achados, []);
});

test("código: HTML cru (dangerouslySetInnerHTML) só nos dados estruturados, com < escapado", () => {
  const achados = codigo.filter((c) => c.texto.includes("dangerouslySetInnerHTML")).map((c) => c.arquivo);
  assert.deepEqual(achados, ["src/components/DadosEstruturados.tsx"]);
  assert.match(codigo.find((c) => c.arquivo === "src/components/DadosEstruturados.tsx")!.texto, /replace\(\/<\/g, "\\\\u003c"\)/);
});

test("código: chave secreta do Supabase nunca no navegador", () => {
  const achados = codigo
    .filter((c) => /^["']use client["']/m.test(c.texto) && /SUPABASE_SECRET_KEY|supabase-servidor/.test(c.texto))
    .map((c) => c.arquivo);
  assert.deepEqual(achados, []);
  assert.doesNotMatch(codigo.map((c) => c.texto).join("\n"), /NEXT_PUBLIC_[A-Z_]*SECRET/);
});

test("git: nenhum arquivo .env com valores versionado (só .env.example)", () => {
  let lista = "";
  try {
    lista = execFileSync("git", ["ls-files"], { cwd: RAIZ, encoding: "utf8" });
  } catch {
    return; // fora de um repositório git (ex.: pacote baixado): nada a conferir
  }
  const envs = lista.split("\n").filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".env.example"));
  assert.deepEqual(envs, []);
});

test("git: nenhum segredo com cara de chave real no código", () => {
  const padroes = [/\$aact_[A-Za-z0-9]{20,}/, /sb_secret_[A-Za-z0-9_-]{20,}/, /\bre_[A-Za-z0-9]{24,}\b/, /eyJhbGciOi[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{40,}\.[A-Za-z0-9_-]{20,}/];
  const achados = codigo.filter((c) => padroes.some((p) => p.test(c.texto))).map((c) => c.arquivo);
  assert.deepEqual(achados, []);
});
