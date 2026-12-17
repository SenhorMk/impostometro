import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FontesConteudo, PaginaConteudo } from "@/components/Conteudo";
import { CalculadoraEstoque } from "@/components/CalculadoraEstoque";
import { ChecklistRegime } from "@/components/ChecklistRegime";
import { Comparar2026x2027 } from "@/components/Comparar2026x2027";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { ExemploFornecedor } from "@/components/ExemploFornecedor";
import { ExemploHospedagem } from "@/components/ExemploHospedagem";
import { TesteCnpj } from "@/components/TesteCnpj";
import { ARTIGOS, artigoPorSlug } from "@/dados/conteudo";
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
        {artigo.ferramenta === "teste-cnpj" && <TesteCnpj />}
        {artigo.ferramenta === "exemplo-hospedagem" && <ExemploHospedagem />}
        {artigo.ferramenta === "exemplo-fornecedor" && <ExemploFornecedor />}
        {artigo.ferramenta === "credito-estoque" && <CalculadoraEstoque />}
        {artigo.ferramenta === "comparar-2026-2027" && <Comparar2026x2027 />}
        {artigo.ferramenta === "checklist-regime" && <ChecklistRegime />}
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
