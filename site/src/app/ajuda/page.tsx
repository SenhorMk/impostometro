import type { Metadata } from "next";
import Link from "next/link";
import { AbrirPergunta } from "@/components/ajuda/AbrirPergunta";
import { BuscaAjuda } from "@/components/ajuda/BuscaAjuda";
import { ComoDarOpiniao } from "@/components/ajuda/ComoDarOpiniao";
import { Cabecalho } from "@/components/Cabecalho";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { Rodape } from "@/components/Rodape";
import { GUIAS, PESQUISAS_PRONTAS, perguntas } from "@/dados/ajuda";
import { ARTIGOS, GLOSSARIO } from "@/dados/conteudo";
import { faseDeTestes, modoDeAcesso } from "@/lib/acesso-regras";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Central de ajuda: como usar a calculadora de CBS e IBS",
  description: `Passo a passo com as telas do ${SITE.nome}: simular uma venda em 2 minutos sem cadastro, preencher pela foto da nota, importar XML, relatório para o contador, várias empresas, painel do mês e perguntas frequentes.`,
  alternates: { canonical: "/ajuda" },
};

const PRIMEIROS_PASSOS = [
  { titulo: "Diga o que você vende", texto: "Com suas palavras: pizzaria, corte de cabelo, roupas." },
  { titulo: "Coloque o valor e a cidade", texto: "O valor de uma venda e onde ela acontece." },
  { titulo: "Veja o imposto e a conta", texto: "CBS e IBS em reais, com a alíquota, a lei e a memória de cálculo oficial." },
];

/**
 * Central de ajuda (T63): primeiros passos, busca, cartões dos guias, perguntas e como dar opinião.
 * Cada guia tem a própria página em /ajuda/[guia]. Conteúdo em src/dados/ajuda.ts.
 * Os textos de preço seguem MODO_ACESSO (fase de testes ou assinatura), lido no build como nas outras páginas.
 */
export default function Ajuda() {
  const fase = faseDeTestes(modoDeAcesso());
  const lista = perguntas(fase);

  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-16">
        <p className="rotulo-secao">Central de ajuda</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Como usar o {SITE.nome}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-suave">
          Não precisa saber de imposto nem criar conta para começar. A primeira resposta sai em 2 minutos.
        </p>

        <section aria-labelledby="comece-titulo" className="mt-8 border border-tinta bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="comece-titulo" className="text-xl font-semibold">Comece aqui: 2 minutos, sem cadastro</h2>
            <span className="font-mono text-xs uppercase tracking-[0.08em] text-suave">grátis · sem login</span>
          </div>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {PRIMEIROS_PASSOS.map((p, i) => (
              <li key={p.titulo} className="flex gap-3">
                <span aria-hidden className="flex size-8 shrink-0 items-center justify-center bg-tinta font-mono text-papel">{i + 1}</span>
                <span>
                  <span className="block font-medium">{p.titulo}</span>
                  <span className="mt-0.5 block text-sm leading-6 text-suave">{p.texto}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/#calculadora" className="botao-primario">Simular agora</Link>
            <Link href="/ajuda/simular" className="text-sm font-medium text-marca-700 underline">Ver o passo a passo com as telas</Link>
          </div>
        </section>

        <p className="mt-6 text-sm leading-6 text-suave">
          <strong className="text-tinta">É contador?</strong> Comece por{" "}
          <Link href="/ajuda/importar" className="text-marca-700 underline">importar as notas do mês</Link>,{" "}
          <Link href="/ajuda/empresas" className="text-marca-700 underline">cadastrar os clientes</Link> e{" "}
          <Link href="/ajuda/relatorio" className="text-marca-700 underline">baixar o relatório</Link>.{" "}
          <strong className="text-tinta">Vai precisar de CNPJ em 2027?</strong>{" "}
          <Link href="/ajuda/cnpj" className="text-marca-700 underline">Faça o teste de 1 minuto</Link>.
        </p>

        <BuscaAjuda
          guias={GUIAS.map((g) => ({
            id: g.id,
            titulo: g.titulo,
            resumo: g.resumo,
            tempo: g.tempo,
            conta: g.conta,
            texto: [g.titulo, g.resumo, ...g.passos, ...(g.dicas ?? [])].join(" "),
          }))}
          perguntas={lista}
          prontas={PESQUISAS_PRONTAS}
          extras={[
            ...ARTIGOS.map((a) => ({
              href: `/artigos/${a.slug}`,
              titulo: a.titulo,
              resumo: a.descricao,
              tipo: "Guia da reforma" as const,
              texto: [a.descricao, ...a.secoes.map((x) => x.titulo)].join(" "),
            })),
            ...GLOSSARIO.map((g) => ({
              href: `/glossario#${g.id}`,
              titulo: g.termo,
              resumo: g.definicao,
              tipo: "Glossário" as const,
              texto: g.definicao,
            })),
          ]}
        />

        <ComoDarOpiniao />

        <AbrirPergunta />
        <DadosEstruturados
          dados={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: lista.map((p) => ({
              "@type": "Question",
              name: p.pergunta,
              acceptedAnswer: { "@type": "Answer", text: p.resposta.join(" ") },
            })),
          }}
        />
      </main>
      <Rodape />
    </>
  );
}
