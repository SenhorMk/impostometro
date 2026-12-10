import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { CopiarEndereco } from "@/components/CopiarEndereco";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { ConversaIA } from "@/components/inicio/ConversaIA";
import { Rodape } from "@/components/Rodape";
import { ENDERECO_MCP, ENDERECO_MCP_CONTA, SITE } from "@/lib/config";
import { calcularExemplo, EXEMPLO_PADRAO } from "@/lib/exemplos";

/**
 * T66: página do conector de IA (/ia). Mostra o endereço do servidor MCP (T65) para copiar e o
 * passo a passo para ligar no Claude e no ChatGPT. Também aponta a API para desenvolvedores.
 * Guia técnico: docs/api-e-mcp.md. Os menus do Claude e do ChatGPT mudam: conferir lá antes de editar.
 */

export const metadata: Metadata = {
  title: "Use no ChatGPT e no Claude: conector de IA para CBS e IBS",
  description: `Ligue o ${SITE.nome} no ChatGPT, no Claude e em outros assistentes de IA e pergunte o imposto de 2027 em conversa. A conta é da calculadora oficial da Receita. Grátis, sem cadastro e sem senha.`,
  alternates: { canonical: "/ia" },
};

const PERGUNTAS_EXEMPLO = [
  { pergunta: "Tenho um salão de beleza em Belo Horizonte. Quanto pago de CBS e IBS num corte de R$ 80 em 2027?", ferramenta: "simular_tributos" },
  { pergunta: "Compare o imposto de um serviço de R$ 5.000 feito por um escritório de consultoria e por um escritório de arquitetura.", ferramenta: "comparar_cenarios" },
  { pergunta: "Qual é o código fiscal de uma consulta médica e ela tem redução?", ferramenta: "buscar_classificacao_fiscal" },
  { pergunta: "Qual é a alíquota da CBS e do IBS em 2027 e de onde vem esse número?", ferramenta: "consultar_aliquotas" },
  { pergunta: "Por que restaurante paga menos? Qual artigo da lei dá a redução?", ferramenta: "consultar_legislacao" },
];

function Passos({ itens }: { itens: ReactNode[] }) {
  return (
    <ol className="mt-5 space-y-3">
      {itens.map((item, i) => (
        <li key={i} className="flex gap-3 leading-7">
          <span aria-hidden className="mt-0.5 flex size-7 shrink-0 items-center justify-center bg-tinta font-mono text-sm text-papel">{i + 1}</span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-tinta">{children}</b>;

export default async function PaginaIA() {
  const exemplo = await calcularExemplo("restaurante");

  const dados = [
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: `Como usar o ${SITE.nome} no Claude`,
      step: [
        "No Claude, abra Customize e depois Connectors.",
        "Clique em + Add e em Add custom connector.",
        `Cole o endereço ${ENDERECO_MCP} e clique em Continue.`,
        "Em Sign-in method, deixe No sign-in e clique em Add.",
        "Numa conversa nova, toque em +, depois em Connectors, e ligue o Calcula Reforma.",
      ].map((text) => ({ "@type": "HowToStep", text })),
    },
  ];

  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-16">
        <p className="rotulo-secao">Conector de IA · novo</p>
        <div className="mt-2 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_27rem]">
          <div>
            <h1 className="font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Pergunte o seu imposto de 2027 <span className="marcatexto">no ChatGPT e no Claude</span>.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-suave">
              Ligue o {SITE.nome} no seu assistente de IA e pergunte em conversa, do seu jeito. Quem faz a conta é a
              calculadora oficial da Receita, a mesma do site. A IA só explica o resultado.
            </p>
            <div className="mt-8 max-w-xl">
              <CopiarEndereco endereco={ENDERECO_MCP} />
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.08em] text-suave">grátis · sem cadastro · sem senha · só consulta</p>
            </div>
            <nav aria-label="Como conectar" className="mt-8 flex flex-wrap gap-3">
              <a href="#claude" className="botao-primario">Conectar no Claude</a>
              <a href="#chatgpt" className="botao-secundario">Conectar no ChatGPT</a>
            </nav>
          </div>
          <ConversaIA resultado={exemplo} cidade={EXEMPLO_PADRAO.cidade} />
        </div>

        <section aria-labelledby="perguntar" className="mt-16 border-t border-tinta pt-10">
          <h2 id="perguntar" className="titulo-secao">O que dá para perguntar</h2>
          <ul className="mt-6 border-t border-borda">
            {PERGUNTAS_EXEMPLO.map(({ pergunta, ferramenta }) => (
              <li key={ferramenta} className="grid gap-1 border-b border-borda py-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-6">
                <span>“{pergunta}”</span>
                <span className="font-mono text-xs text-suave sm:pt-1">{ferramenta}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-suave">
            Se faltar alguma informação (a cidade, por exemplo), o assistente pergunta. Cada resposta traz a versão da
            calculadora, a alíquota usada, a fonte e o que foi assumido.
          </p>
        </section>

        <section id="claude" aria-labelledby="titulo-claude" className="mt-16 scroll-mt-20 border-t border-tinta pt-10">
          <h2 id="titulo-claude" className="titulo-secao">Conectar no Claude</h2>
          <p className="mt-3 text-suave">Funciona no site claude.ai e no aplicativo do Claude, inclusive no plano grátis (que permite 1 conector personalizado).</p>
          <Passos
            itens={[
              <>Abra o Claude e vá em <B>Customize</B> (Personalizar) e depois em <B>Connectors</B> (Conectores).</>,
              <>Clique em <B>+ Add</B> e escolha <B>Add custom connector</B>.</>,
              <>Cole o endereço <code className="break-all font-mono text-sm">{ENDERECO_MCP}</code> e clique em <B>Continue</B>.</>,
              <>Confira o nome “Calcula Reforma”. Em <B>Sign-in method</B>, deixe <B>No sign-in</B> (sem login) e clique em <B>Add</B>.</>,
              <>Numa conversa nova, toque no <B>+</B> (embaixo, à esquerda), depois em <B>Connectors</B>, e ligue o <B>Calcula Reforma</B>.</>,
              <>Pergunte, por exemplo: “Quanto pago de CBS e IBS numa venda de R$ 1.000 na minha pizzaria em São Paulo em 2027?”</>,
            ]}
          />
        </section>

        <section id="chatgpt" aria-labelledby="titulo-chatgpt" className="mt-16 scroll-mt-20 border-t border-tinta pt-10">
          <h2 id="titulo-chatgpt" className="titulo-secao">Conectar no ChatGPT</h2>
          <p className="mt-3 text-suave">
            Pelo navegador do computador (no celular ainda não dá). O ChatGPT libera conectores personalizados nos planos
            pagos; nas contas de empresa, quem adiciona é o administrador.
          </p>
          <Passos
            itens={[
              <>Abra o chatgpt.com e vá em <B>Plugins</B> (em algumas contas aparece como <B>Apps</B> ou <B>Conectores</B>; se não aparecer, ligue o <B>Modo desenvolvedor</B> nas Configurações).</>,
              <>Clique no <B>+</B> e escolha adicionar um servidor MCP personalizado.</>,
              <>Nome: <B>Calcula Reforma</B>. Em <B>Connection</B> (conexão), cole <code className="break-all font-mono text-sm">{ENDERECO_MCP}</code>.</>,
              <>Em autenticação, escolha <B>sem autenticação</B>.</>,
              <>Marque o aviso, clique em <B>Create</B> (criar), confira as 5 ferramentas e instale.</>,
              <>Numa conversa nova, digite <B>@</B>, escolha <B>Calcula Reforma</B> e faça a pergunta.</>,
            ]}
          />
          <p className="mt-4 text-sm text-suave">As telas do ChatGPT mudam com frequência. Se um nome de menu não bater, procure a opção de adicionar um servidor MCP pelo endereço (URL).</p>
        </section>

        <section aria-labelledby="titulo-outros" className="mt-16 border-t border-tinta pt-10">
          <h2 id="titulo-outros" className="titulo-secao">Outros assistentes</h2>
          <p className="mt-3 max-w-2xl leading-7 text-suave">
            Qualquer assistente que aceite servidores MCP remotos (o padrão aberto que o ChatGPT e o Claude usam) funciona
            com o mesmo endereço. No Claude Code, por exemplo:
          </p>
          <pre className="mt-4 overflow-x-auto border border-tinta bg-white p-4 font-mono text-sm">claude mcp add --transport http calcula-reforma {ENDERECO_MCP}</pre>
        </section>

        <section aria-labelledby="titulo-confianca" className="mt-16 grid gap-8 border-t border-tinta pt-10 md:grid-cols-3">
          <h2 id="titulo-confianca" className="sr-only">Por que dá para confiar</h2>
          <div>
            <p className="font-semibold">A conta é da calculadora oficial</p>
            <p className="mt-2 text-sm leading-6 text-suave">A IA não inventa número: ela chama a mesma calculadora do site, conferida contra a oficial da Receita em 1.519 casos, e repete o resultado.</p>
          </div>
          <div>
            <p className="font-semibold">Conta aberta em toda resposta</p>
            <p className="mt-2 text-sm leading-6 text-suave">Alíquota e fonte, redução e artigo da lei, memória de cálculo oficial, versão da calculadora e o que foi assumido.</p>
          </div>
          <div>
            <p className="font-semibold">Nenhum dado seu</p>
            <p className="mt-2 text-sm leading-6 text-suave">O conector não pede nome, CPF, CNPJ nem notas, e não guarda as perguntas. Só faz consultas, nunca altera nada.</p>
          </div>
        </section>

        <section id="conta" aria-labelledby="titulo-conta" className="mt-16 scroll-mt-20 border-t border-tinta pt-10">
          <p className="rotulo-secao">Novo · com a sua conta</p>
          <h2 id="titulo-conta" className="titulo-secao">Pergunte sobre as suas notas</h2>
          <p className="mt-3 max-w-2xl leading-7 text-suave">
            Tem conta no {SITE.nome}? Use o conector com login e pergunte sobre o que já está na sua conta: “quanto deu de CBS e
            IBS em março?”, “qual produto pesou mais?”, “tem nota com problema?”, “o que eu preciso resolver?”, “o imposto destacado nas notas bate com o calculado?”, “monte a planilha do mês para o meu contador”.
            Também dá para mandar o XML de uma nota na conversa e pedir o cálculo.
          </p>
          <div className="mt-6 max-w-2xl">
            <CopiarEndereco endereco={ENDERECO_MCP_CONTA} rotulo="Endereço do conector com login" />
          </div>
          <Passos
            itens={[
              <>Adicione o conector como nos passos acima, mas com o endereço <code className="break-all font-mono text-sm">{ENDERECO_MCP_CONTA}</code>. No Claude, deixe o <B>Sign-in method</B> em <B>OAuth</B>; no ChatGPT, escolha autenticação <B>OAuth</B>.</>,
              <>O assistente abre a página do {SITE.nome}: entre na sua conta e clique em <B>Autorizar</B>.</>,
              <>Pronto. Pergunte sobre as suas notas, empresas e meses. Este conector também faz tudo o que o conector sem login faz.</>,
            ]}
          />
          <ul className="mt-6 grid max-w-3xl gap-3 text-sm leading-6 text-suave sm:grid-cols-2">
            <li className="border border-borda bg-white p-4"><strong className="text-tinta">Você escolhe o que ele vê.</strong> Em Minha conta → Acesso e segurança → Assistentes de IA você liga ou desliga cada ferramenta e escolhe as empresas.</li>
            <li className="border border-borda bg-white p-4"><strong className="text-tinta">Ele não muda nada.</strong> O banco não deixa o assistente alterar nem apagar. Para guardar notas ou apagar um cálculo, ele pede e você aprova em Minha conta → Pendências e aprovações.</li>
            <li className="border border-borda bg-white p-4"><strong className="text-tinta">Tudo fica registrado.</strong> Cada uso aparece na atividade da conta. Dá para desconectar a qualquer momento.</li>
            <li className="border border-borda bg-white p-4"><strong className="text-tinta">Mesmos números do site.</strong> As somas são das notas já calculadas pela calculadora oficial, com as versões de cada cálculo.</li>
          </ul>
        </section>

        <section id="api" aria-labelledby="titulo-api" className="mt-16 scroll-mt-20 border-t border-tinta pt-10">
          <h2 id="titulo-api" className="titulo-secao">Para desenvolvedores: API</h2>
          <p className="mt-3 max-w-2xl leading-7 text-suave">
            As mesmas 5 consultas estão numa API pública e grátis, descrita no padrão OpenAPI. Funciona sem chave (limite por
            IP); com uma chave grátis criada na conta, o limite é 10 vezes maior e o uso aparece na conta.
          </p>
          <pre className="mt-4 overflow-x-auto border border-tinta bg-white p-4 font-mono text-sm">{`curl -X POST https://calculareforma.mkautobots.site/api/v1/simular \\
  -H 'content-type: application/json' \\
  -d '{"valor":1000,"uf":"SP","cidade":"São Paulo","atividade":"pizzaria"}'`}</pre>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/desenvolvedores" className="font-medium text-marca-700 underline">Portal para desenvolvedores</Link>
            <a href="/api/v1/openapi.json" className="font-medium text-marca-700 underline">Documentação OpenAPI</a>
            <a href="https://github.com/SenhorMk/impostometro/blob/main/docs/api-e-mcp.md" className="font-medium text-marca-700 underline" target="_blank" rel="noopener noreferrer">Guia técnico</a>
          </div>
        </section>

        <aside className="mt-16 border-l-2 border-tinta pl-4 text-sm leading-relaxed text-suave">
          ChatGPT é marca da OpenAI e Claude é marca da Anthropic; o {SITE.nome} não tem ligação com elas. Este site não é do
          governo. Os resultados são simulações para planejamento: confirme com o seu contador.{" "}
          <Link href="/ajuda/ia" className="underline">Passo a passo na central de ajuda</Link>.
        </aside>
      </main>
      <Rodape />
      <DadosEstruturados dados={dados} />
    </>
  );
}
