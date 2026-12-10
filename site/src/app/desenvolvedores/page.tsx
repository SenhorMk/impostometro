import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import type { ReactNode } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { CopiarEndereco } from "@/components/CopiarEndereco";
import { Rodape } from "@/components/Rodape";
import { simularTributos, URL_PUBLICA, VERSAO_API } from "@/lib/agentes";
import { FERRAMENTAS_DA_CONTA } from "@/lib/agentes-conta-ferramentas";
import { FERRAMENTAS } from "@/lib/agentes-ferramentas";
import { LIMITES_API, LIMITES_COM_CHAVE } from "@/lib/agentes-http";
import { ENDERECO_MCP, ENDERECO_MCP_CONTA, SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "API e MCP para desenvolvedores: CBS e IBS com a calculadora oficial",
  description:
    "API REST grátis (OpenAPI) e servidores MCP para calcular a CBS e o IBS da reforma tributária com a calculadora oficial da Receita. Exemplos em curl, JavaScript e Python, limites, chaves e como conectar agentes.",
  alternates: { canonical: "/desenvolvedores" },
};

/**
 * T68: portal para desenvolvedores (etapa 4 do "agentic first"). Tudo nesta página sai do mesmo
 * catálogo que o MCP e o OpenAPI usam (agentes-ferramentas.ts e agentes-conta-ferramentas.ts) e a
 * resposta de exemplo é calculada pelo porte no build: nenhum número digitado à mão.
 */
async function respostaDeExemplo() {
  "use cache";
  cacheLife("max");
  return simularTributos({ valor: 1000, uf: "SP", cidade: "São Paulo", atividade: "pizzaria", data: "2027-01-15" });
}

const ROTAS: Record<string, { metodo: "GET" | "POST"; caminho: string; grupo: keyof typeof LIMITES_API }> = {
  simular_tributos: { metodo: "POST", caminho: "/api/v1/simular", grupo: "simular" },
  comparar_cenarios: { metodo: "POST", caminho: "/api/v1/comparar", grupo: "comparar" },
  consultar_aliquotas: { metodo: "GET", caminho: "/api/v1/aliquotas", grupo: "consulta" },
  buscar_classificacao_fiscal: { metodo: "GET", caminho: "/api/v1/classificacao?consulta=pizza", grupo: "consulta" },
  consultar_legislacao: { metodo: "GET", caminho: "/api/v1/legislacao?cClassTrib=200047", grupo: "consulta" },
};

const Codigo = ({ children, titulo }: { children: string; titulo?: string }) => (
  <figure className="mt-4">
    {titulo && <figcaption className="border border-b-0 border-tinta bg-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-suave">{titulo}</figcaption>}
    <pre className="overflow-x-auto border border-tinta bg-tinta p-4 font-mono text-[13px] leading-6 text-papel">{children}</pre>
  </figure>
);

const Secao = ({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) => (
  <section id={id} aria-labelledby={`t-${id}`} className="mt-16 scroll-mt-20 border-t border-tinta pt-10">
    <h2 id={`t-${id}`} className="titulo-secao">
      {titulo}
    </h2>
    {children}
  </section>
);

const corpoSimular = `{ "valor": 1000, "uf": "SP", "cidade": "São Paulo", "atividade": "pizzaria", "data": "2027-01-15" }`;

export default async function PaginaDesenvolvedores() {
  const exemplo = await respostaDeExemplo();
  const resumo = exemplo.ok
    ? JSON.stringify(
        {
          ok: true,
          resumo: exemplo.resumo,
          entradaUsada: { municipio: exemplo.entradaUsada.municipio, codigo: exemplo.entradaUsada.codigo, cClassTrib: exemplo.entradaUsada.cClassTrib },
          premissas: exemplo.premissas.slice(0, 1),
          "resultado": "… memória de cálculo oficial, item a item …",
          transparencia: { calculadoraOficial: { versao: exemplo.transparencia.calculadoraOficial.versao }, tabelaAliquotas: { versao: exemplo.transparencia.tabelaAliquotas.versao, status: exemplo.transparencia.tabelaAliquotas.status } },
        },
        null,
        2,
      )
    : "";

  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-16">
        <p className="rotulo-secao">Para desenvolvedores · API {VERSAO_API}</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
          CBS e IBS no seu sistema, <span className="marcatexto">com a calculadora oficial</span>.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-suave">
          Uma API REST (OpenAPI 3.1) e dois servidores MCP para agentes de IA. A conta é feita pelo porte da calculadora que a Receita Federal publicou
          (licença MIT), conferido contra a oficial em 1.519 casos. Grátis, sem cadastro para começar.
        </p>
        <nav aria-label="Nesta página" className="mt-8 flex flex-wrap gap-2 text-sm">
          {[
            ["#comecar", "Começar em 1 minuto"],
            ["#rotas", "Rotas"],
            ["#mcp", "Agentes de IA (MCP)"],
            ["#chaves", "Chaves e limites"],
            ["#respostas", "Respostas e erros"],
            ["#versoes", "Versões"],
          ].map(([href, rotulo]) => (
            <a key={href} href={href} className="border border-tinta px-3 py-1.5 hover:bg-tinta hover:text-papel">
              {rotulo}
            </a>
          ))}
        </nav>

        <Secao id="comecar" titulo="Começar em 1 minuto">
          <p className="mt-3 max-w-2xl leading-7 text-suave">Sem chave e sem cadastro. Copie e rode:</p>
          <Codigo titulo="curl">{`curl -s ${URL_PUBLICA}/api/v1/simular \\
  -H "Content-Type: application/json" \\
  -d '${corpoSimular}'`}</Codigo>
          <Codigo titulo="JavaScript (fetch)">{`const r = await fetch("${URL_PUBLICA}/api/v1/simular", {
  method: "POST",
  headers: { "Content-Type": "application/json" /*, "X-Api-Key": process.env.CALCULA_REFORMA_CHAVE */ },
  body: JSON.stringify(${corpoSimular}),
});
const dados = await r.json();
console.log(dados.resumo); // valores em centavos`}</Codigo>
          <Codigo titulo="Python (requests)">{`import requests

r = requests.post("${URL_PUBLICA}/api/v1/simular", json=${corpoSimular})
print(r.json()["resumo"])  # valores em centavos`}</Codigo>
          {resumo && <Codigo titulo="Resposta (resumida; calculada pelo porte no build desta página)">{resumo}</Codigo>}
        </Secao>

        <Secao id="rotas" titulo="Rotas">
          <p className="mt-3 max-w-2xl leading-7 text-suave">
            Documento completo:{" "}
            <a href="/api/v1/openapi.json" className="underline">
              /api/v1/openapi.json
            </a>{" "}
            (importa no Postman, Insomnia, Swagger UI ou num gerador de cliente).
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[40rem] border border-tinta text-left text-sm">
              <thead className="bg-tinta text-papel">
                <tr>
                  <th className="p-3">Rota</th>
                  <th className="p-3">O que faz</th>
                  <th className="p-3">Limite/min sem chave · com chave</th>
                </tr>
              </thead>
              <tbody>
                {FERRAMENTAS.map((f) => {
                  const r = ROTAS[f.nome];
                  return (
                    <tr key={f.nome} className="border-t border-borda align-top">
                      <td className="p-3 font-mono text-[13px]">
                        <span className="font-semibold">{r.metodo}</span> {r.caminho}
                      </td>
                      <td className="p-3">
                        <span className="font-medium">{f.titulo}</span>
                        <span className="mt-1 block text-suave">MCP: {f.nome}</span>
                      </td>
                      <td className="p-3 font-mono">
                        {LIMITES_API[r.grupo]} · {LIMITES_COM_CHAVE[r.grupo]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Secao>

        <Secao id="mcp" titulo="Agentes de IA (MCP)">
          <p className="mt-3 max-w-2xl leading-7 text-suave">
            Dois servidores MCP remotos (Streamable HTTP, sem estado, protocolo 2026-07-28 e 2025-03-26 a 2025-11-25):
          </p>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div>
              <CopiarEndereco endereco={ENDERECO_MCP} rotulo="Público · sem login" />
              <p className="mt-2 text-sm text-suave">As {FERRAMENTAS.length} ferramentas da API. Nenhum dado pessoal.</p>
            </div>
            <div>
              <CopiarEndereco endereco={ENDERECO_MCP_CONTA} rotulo="Com login · OAuth 2.1" />
              <p className="mt-2 text-sm text-suave">
                Mais {FERRAMENTAS_DA_CONTA.length} ferramentas que leem a conta de quem autorizar: {FERRAMENTAS_DA_CONTA.map((f) => f.nome).join(", ")}.
              </p>
            </div>
          </div>
          <Codigo titulo="Claude Code">{`claude mcp add --transport http calcula-reforma ${ENDERECO_MCP}
# com login (abre o navegador para autorizar):
claude mcp add --transport http calcula-reforma-conta ${ENDERECO_MCP_CONTA}`}</Codigo>
          <Codigo titulo="Cursor, VS Code e outros clientes (mcp.json)">{JSON.stringify(
            { mcpServers: { "calcula-reforma": { type: "http", url: ENDERECO_MCP }, "calcula-reforma-conta": { type: "http", url: ENDERECO_MCP_CONTA } } },
            null,
            2,
          )}</Codigo>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-suave">
            Claude e ChatGPT (sem programar): passo a passo em{" "}
            <Link href="/ia" className="underline">
              Usar com IA
            </Link>
            . Login do conector com conta: descoberta por <code className="font-mono">/.well-known/oauth-protected-resource/api/mcp/conta</code> (RFC 9728),
            registro dinâmico de cliente e PKCE; a pessoa autoriza em {URL_PUBLICA.replace("https://", "")}/oauth/consent e controla as permissões na conta.
          </p>
        </Secao>

        <Secao id="chaves" titulo="Chaves e limites">
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div className="leading-7 text-suave">
              <p>
                <b className="text-tinta">Sem chave:</b> limite por endereço IP. Bom para testar e para uso pequeno.
              </p>
              <p className="mt-3">
                <b className="text-tinta">Com chave (grátis):</b> limite 10 vezes maior, contado pela chave, e o uso de cada dia aparece na conta. Crie em{" "}
                <Link href="/conta/desenvolvedor" className="underline">
                  Minha conta → API e integrações
                </Link>{" "}
                (até 5 chaves; a chave aparece uma vez só e o site guarda só um resumo dela).
              </p>
              <p className="mt-3">Chave errada ou revogada responde 401, para você perceber na hora.</p>
            </div>
            <Codigo titulo="Mandar a chave">{`X-Api-Key: cr_...
# ou
Authorization: Bearer cr_...`}</Codigo>
          </div>
          <p className="mt-4 text-sm text-suave">
            Uso comercial em volume, integração com ERP ou lote de notas pela API: fale com a gente em{" "}
            <Link href="/contato" className="underline">
              contato
            </Link>
            . Planos de API ainda não têm preço definido.
          </p>
        </Secao>

        <Secao id="respostas" titulo="Respostas e erros">
          <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-5 leading-7 text-suave">
            <li>
              Valores em <b className="text-tinta">centavos</b> (inteiros). Toda resposta de sucesso traz <code className="font-mono">ok: true</code> e o bloco{" "}
              <code className="font-mono">transparencia</code>: versão e commit da calculadora oficial, versão das tabelas, tabela de alíquotas (com status e fontes),
              data usada e aviso de site não oficial.
            </li>
            <li>
              Item que a calculadora não calculou volta com o motivo, <b className="text-tinta">sem número inventado</b>. Premissas (por exemplo, classificação padrão
              000001) vêm em <code className="font-mono">premissas</code>.
            </li>
            <li>
              Erro: HTTP 400 com <code className="font-mono">{`{ "ok": false, "erro": { "codigo", "mensagem", "dica" } }`}</code>. 401 chave inválida, 413 pedido
              grande demais, 429 limite (veja <code className="font-mono">Retry-After</code>).
            </li>
            <li>
              Saúde do serviço:{" "}
              <a href="/api/saude" className="underline">
                /api/saude
              </a>{" "}
              (faz um cálculo de verdade e responde 200 se a calculadora estiver de pé).
            </li>
          </ul>
        </Secao>

        <Secao id="versoes" titulo="Versões">
          <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-5 leading-7 text-suave">
            <li>
              API {VERSAO_API}. Campos novos podem aparecer a qualquer momento; mudar o sentido de um campo ou tirar um sobe a versão principal e fica avisado aqui antes.
            </li>
            <li>
              A calculadora oficial e as alíquotas mudam quando a Receita ou o Senado mudam: a versão usada vem em cada resposta. Guarde-a junto com o resultado.
            </li>
            <li>
              Código aberto do porte e desta API:{" "}
              <a href="https://github.com/SenhorMk/impostometro" className="underline">
                github.com/SenhorMk/impostometro
              </a>
              .
            </li>
          </ul>
          <p className="mt-6 max-w-3xl text-xs leading-5 text-suave">
            {SITE.nome} não é do governo e não tem ligação com a Receita Federal. Resultados são simulações e não substituem o contador. Claude e ChatGPT são marcas
            de terceiros.
          </p>
        </Secao>
      </main>
      <Rodape />
    </>
  );
}
