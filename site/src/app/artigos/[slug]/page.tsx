import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FontesConteudo, PaginaConteudo } from "@/components/Conteudo";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { GradeFerramentas } from "@/components/ferramentas/Cartoes";
import { FerramentaEmbutida } from "@/components/ferramentas/FerramentaEmbutida";
import { ARTIGOS, artigoPorSlug } from "@/dados/conteudo";
import { FERRAMENTAS } from "@/dados/ferramentas";
import { SITE } from "@/lib/config";
import { ORGANIZACAO, URL_SITE } from "@/lib/seo";

export function generateStaticParams() {
  return ARTIGOS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/artigos/[slug]">): Promise<Metadata> {
  const artigo = artigoPorSlug((await params).slug);
  if (!artigo) notFound();
  return {
    title: artigo.titulo,
    description: artigo.descricao,
    alternates: { canonical: `/artigos/${artigo.slug}` },
    openGraph: { type: "article", title: artigo.titulo, description: artigo.descricao, modifiedTime: artigo.atualizadoEm, locale: "pt_BR", siteName: SITE.nomeCompleto },
  };
}

export default async function Artigo({ params }: PageProps<"/artigos/[slug]">) {
  const artigo = artigoPorSlug((await params).slug);
  if (!artigo) notFound();

  return (
    <PaginaConteudo titulo={artigo.titulo} descricao={artigo.descricao}>
      <article className="mt-8">
        <p className="text-sm text-suave">Revisão editorial: <time dateTime={artigo.atualizadoEm}>{artigo.atualizadoEm.split("-").reverse().join("/")}</time></p>
        {artigo.ferramenta && <FerramentaEmbutida id={artigo.ferramenta} />}
        {artigo.secoes.map((secao) => (
          <section key={secao.titulo} className="mt-10">
            <h2 className="font-serif text-3xl font-semibold tracking-tight">{secao.titulo}</h2>
            {secao.paragrafos.map((paragrafo) => <p key={paragrafo} className="mt-4 leading-7 text-suave">{paragrafo}</p>)}
            {secao.fontes && <FontesConteudo fontes={secao.fontes} />}
            {secao.link && (
              <p className="mt-4">
                <Link href={secao.link.href} className="font-medium underline underline-offset-4 hover:text-marca-700">{secao.link.rotulo} →</Link>
              </p>
            )}
          </section>
        ))}
      </article>
      {/* T77: as ferramentas também ficam à vista no fim de cada guia, não só dentro de um artigo. */}
      <section className="mt-12 border-t border-tinta pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold">Ferramentas para usar agora</h2>
          <Link href="/ferramentas" className="text-sm font-medium underline underline-offset-4">Ver todas</Link>
        </div>
        <GradeFerramentas ferramentas={FERRAMENTAS.filter((f) => f.inicio && !f.conta).slice(0, 6)} compacto colunas={3} className="mt-5" />
      </section>
      <DadosEstruturados
        dados={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: artigo.titulo,
            description: artigo.descricao,
            dateModified: artigo.atualizadoEm,
            inLanguage: "pt-BR",
            mainEntityOfPage: new URL(`/artigos/${artigo.slug}`, URL_SITE).href,
            publisher: ORGANIZACAO,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Início", item: new URL("/", URL_SITE).href },
              { "@type": "ListItem", position: 2, name: "Guias da reforma", item: new URL("/artigos", URL_SITE).href },
              { "@type": "ListItem", position: 3, name: artigo.titulo, item: new URL(`/artigos/${artigo.slug}`, URL_SITE).href },
            ],
          },
        ]}
      />
    </PaginaConteudo>
  );
}
