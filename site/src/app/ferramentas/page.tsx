import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { GradeFerramentas } from "@/components/ferramentas/Cartoes";
import { Rodape } from "@/components/Rodape";
import { FERRAMENTAS, GRUPOS } from "@/dados/ferramentas";
import { ORGANIZACAO, URL_SITE } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Ferramentas da reforma tributária 2027",
  description:
    "Todas as ferramentas grátis do site num lugar só: calcular uma venda, comparar 2026 x 2027, crédito do estoque, teste do CNPJ, checklist por regime e mais.",
  alternates: { canonical: "/ferramentas" },
};

/** T77: todas as ferramentas do site, por grupo. A lista vem de dados/ferramentas.ts. */
export default function Ferramentas() {
  return (
    <>
      <Cabecalho />
      <main>
        <section className="border-b border-tinta bg-fundo">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
            <p className="rotulo-secao">Ferramentas</p>
            <h1 className="mt-3 max-w-3xl font-serif text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              Tudo o que dá para fazer aqui, <span className="marcatexto">num lugar só</span>.
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-suave">
              Escolha uma ferramenta e use na hora. As de calcular usam a calculadora oficial da Receita Federal; as
              marcadas com “Com conta” pedem só o seu e-mail para entrar.
            </p>
            <nav aria-label="Grupos de ferramentas" className="mt-6 flex flex-wrap gap-2">
              {GRUPOS.map((g) => (
                <a key={g.id} href={`#${g.id}`} className="border border-tinta bg-white px-3 py-1.5 text-sm font-medium transition hover:bg-tinta hover:text-papel">
                  {g.nome}
                </a>
              ))}
            </nav>
          </div>
        </section>
        {GRUPOS.map((g) => (
          <section key={g.id} id={g.id} className="scroll-mt-20 border-b border-borda">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 className="font-serif text-3xl font-semibold tracking-tight">{g.nome}</h2>
                <p className="text-sm text-suave">{g.descricao}</p>
              </div>
              <GradeFerramentas ferramentas={FERRAMENTAS.filter((f) => f.grupo === g.id)} className="mt-6" />
              {g.id === "conta" && (
                <p className="mt-4 text-sm text-suave">
                  Ainda não tem conta?{" "}
                  <Link href="/entrar" className="font-medium text-tinta underline underline-offset-4">Entre com o seu e-mail</Link>.
                </p>
              )}
            </div>
          </section>
        ))}
      </main>
      <Rodape />
      <DadosEstruturados
        dados={[
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Ferramentas da reforma tributária 2027",
            itemListElement: FERRAMENTAS.filter((f) => !f.conta).map((f, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: f.nome,
              url: new URL(f.href, URL_SITE).href,
            })),
          },
          { "@context": "https://schema.org", "@type": "WebPage", name: "Ferramentas", url: new URL("/ferramentas", URL_SITE).href, publisher: ORGANIZACAO, inLanguage: "pt-BR" },
        ]}
      />
    </>
  );
}
