import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cabecalho } from "@/components/Cabecalho";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { GradeFerramentas } from "@/components/ferramentas/Cartoes";
import { FerramentaEmbutida } from "@/components/ferramentas/FerramentaEmbutida";
import { IconeFerramenta } from "@/components/ferramentas/Icone";
import { Rodape } from "@/components/Rodape";
import { artigoPorSlug } from "@/dados/conteudo";
import { FERRAMENTAS, FERRAMENTAS_COM_PAGINA, ferramentaPorSlug } from "@/dados/ferramentas";
import { SITE } from "@/lib/config";
import { ORGANIZACAO, URL_SITE } from "@/lib/seo";

export function generateStaticParams() {
  return FERRAMENTAS_COM_PAGINA.map(({ pagina }) => ({ slug: pagina.slug }));
}

export async function generateMetadata({ params }: PageProps<"/ferramentas/[slug]">): Promise<Metadata> {
  const f = ferramentaPorSlug((await params).slug);
  if (!f) notFound();
  return {
    title: f.pagina.titulo,
    description: f.pagina.descricao,
    alternates: { canonical: `/ferramentas/${f.pagina.slug}` },
    openGraph: { title: f.pagina.titulo, description: f.pagina.descricao, locale: "pt_BR", siteName: SITE.nomeCompleto },
  };
}

/**
 * T77: página própria de uma ferramenta que antes só aparecia dentro de um guia.
 * A ferramenta vem primeiro; a explicação fica no guia, a um clique.
 */
export default async function PaginaFerramenta({ params }: PageProps<"/ferramentas/[slug]">) {
  const f = ferramentaPorSlug((await params).slug);
  if (!f) notFound();
  const guia = artigoPorSlug(f.pagina.guia);
  const outras = FERRAMENTAS.filter((o) => o.id !== f.id && o.inicio && !o.conta).slice(0, 4);

  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
        <nav aria-label="Você está em" className="font-mono text-xs uppercase tracking-[0.1em] text-suave">
          <Link href="/ferramentas" className="underline underline-offset-4 hover:text-tinta">Ferramentas</Link>
          <span aria-hidden> / </span>
          <span>{f.nome}</span>
        </nav>
        <div className="mt-5 flex items-start gap-4">
          <span className="hidden h-14 w-14 shrink-0 place-items-center border border-tinta bg-destaque sm:grid">
            <IconeFerramenta icone={f.icone} className="h-7 w-7" />
          </span>
          <div>
            <h1 className="font-serif text-3xl font-semibold leading-[1.1] tracking-tight sm:text-[2.6rem]">{f.pagina.titulo}</h1>
            <p className="mt-3 text-lg leading-relaxed text-suave">{f.pagina.descricao}</p>
          </div>
        </div>

        <div className="mt-6">
          <FerramentaEmbutida id={f.pagina.embutida} />
        </div>

        {guia && (
          <Link href={`/artigos/${guia.slug}`} className="group mt-10 flex items-center justify-between gap-4 border border-tinta bg-fundo p-5 transition hover:bg-white">
            <span>
              <span className="rotulo-secao">Entenda o assunto</span>
              <span className="mt-1 block font-semibold group-hover:underline group-hover:underline-offset-4">{guia.titulo}</span>
            </span>
            <span aria-hidden className="text-xl transition-transform group-hover:translate-x-1">→</span>
          </Link>
        )}

        <p className="mt-6 border-l-2 border-tinta pl-4 text-sm leading-relaxed text-suave">
          Simulação educativa. Confirme o enquadramento com o seu contador antes de emitir notas ou tomar decisões. Este site não é do governo.
        </p>

        <section className="mt-12 border-t border-tinta pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold">Outras ferramentas</h2>
            <Link href="/ferramentas" className="text-sm font-medium underline underline-offset-4">Ver todas</Link>
          </div>
          <GradeFerramentas ferramentas={outras} compacto className="mt-5" />
        </section>
      </main>
      <Rodape />
      <DadosEstruturados
        dados={[
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: f.pagina.titulo,
            description: f.pagina.descricao,
            url: new URL(`/ferramentas/${f.pagina.slug}`, URL_SITE).href,
            applicationCategory: "FinanceApplication",
            operatingSystem: "Qualquer navegador",
            isAccessibleForFree: true,
            inLanguage: "pt-BR",
            provider: ORGANIZACAO,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Início", item: new URL("/", URL_SITE).href },
              { "@type": "ListItem", position: 2, name: "Ferramentas", item: new URL("/ferramentas", URL_SITE).href },
              { "@type": "ListItem", position: 3, name: f.nome, item: new URL(`/ferramentas/${f.pagina.slug}`, URL_SITE).href },
            ],
          },
        ]}
      />
    </>
  );
}
