import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ComoDarOpiniao } from "@/components/ajuda/ComoDarOpiniao";
import { Cabecalho } from "@/components/Cabecalho";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { Rodape } from "@/components/Rodape";
import { GUIAS, guiaPorId } from "@/dados/ajuda";
import { faseDeTestes, modoDeAcesso } from "@/lib/acesso-regras";
import { SITE } from "@/lib/config";
import { URL_SITE } from "@/lib/seo";

export function generateStaticParams() {
  return GUIAS.map(({ id }) => ({ guia: id }));
}

export async function generateMetadata({ params }: PageProps<"/ajuda/[guia]">): Promise<Metadata> {
  const guia = guiaPorId((await params).guia);
  if (!guia) notFound();
  return {
    title: `${guia.titulo}: passo a passo`,
    description: `${guia.resumo} Passo a passo com as telas do ${SITE.nome}.`,
    alternates: { canonical: `/ajuda/${guia.id}` },
  };
}

/** Um guia da central de ajuda (T63): passos com o nome exato dos botões, prints reais e o próximo guia. */
export default async function PaginaGuia({ params }: PageProps<"/ajuda/[guia]">) {
  const guia = guiaPorId((await params).guia);
  if (!guia) notFound();
  const fase = faseDeTestes(modoDeAcesso());
  const acesso = fase ? guia.acesso : (guia.acessoAssinatura ?? guia.acesso);
  const i = GUIAS.indexOf(guia);
  const anterior = GUIAS[i - 1];
  const proximo = GUIAS[i + 1];

  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
        <nav aria-label="Você está em" className="font-mono text-xs uppercase tracking-[0.1em] text-suave">
          <Link href="/ajuda" className="underline underline-offset-4">Central de ajuda</Link>
          <span aria-hidden> / </span>
          <span>Guia {i + 1} de {GUIAS.length}</span>
        </nav>
        <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{guia.titulo}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-suave">{guia.resumo}</p>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          <li className="bg-marca-50 px-2.5 py-1 text-marca-900">{acesso}</li>
          <li className="border border-borda px-2.5 py-1 text-suave">Leva {guia.tempo}</li>
        </ul>

        <div className={guia.imagens.length > 0 ? "mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]" : "mt-10"}>
          <div>
            <h2 className="text-xl font-semibold">Passo a passo</h2>
            <ol className="mt-5 space-y-5">
              {guia.passos.map((passo, n) => (
                <li key={passo} className="flex gap-4 leading-7">
                  <span aria-hidden className="flex size-8 shrink-0 items-center justify-center bg-tinta font-mono text-papel">{n + 1}</span>
                  <span className="pt-0.5">{passo}</span>
                </li>
              ))}
            </ol>
            {guia.dicas && (
              <div className="mt-8 border-l-2 border-tinta pl-4 text-sm leading-6 text-suave">
                <p className="font-semibold text-tinta">Dicas</p>
                <ul className="mt-1 list-disc space-y-1.5 pl-5">
                  {guia.dicas.map((d) => <li key={d}>{d}</li>)}
                </ul>
              </div>
            )}
            <Link href={guia.ir.href} className="botao-primario mt-8 inline-flex">{guia.ir.rotulo}</Link>
          </div>
          {guia.imagens.length > 0 && (
            <div className={`grid content-start gap-5 lg:sticky lg:top-20 lg:grid-cols-1 ${guia.imagens.length > 1 ? "grid-cols-2" : ""}`}>
              {guia.imagens.map((im) => (
                <figure key={im.arquivo} className="mx-auto w-full max-w-xs">
                  <a href={im.arquivo} target="_blank" rel="noopener" title="Abrir a imagem inteira">
                    <Image
                      src={im.arquivo}
                      alt={im.alt}
                      width={im.largura}
                      height={im.altura}
                      unoptimized
                      loading="lazy"
                      className="max-h-[22rem] w-full border border-borda bg-white object-cover object-top shadow-sm sm:max-h-[30rem] lg:max-h-[34rem]"
                    />
                  </a>
                  <figcaption className="mt-2 text-xs leading-5 text-suave max-sm:line-clamp-3">{im.alt}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>

        <nav aria-label="Outros guias" className="mt-14 grid gap-3 border-t border-borda pt-6 sm:grid-cols-2">
          {anterior ? (
            <Link href={`/ajuda/${anterior.id}`} className="border border-borda bg-white p-4 hover:border-tinta">
              <span className="block font-mono text-xs uppercase tracking-[0.08em] text-suave">← Anterior</span>
              <span className="mt-1 block font-medium">{anterior.titulo}</span>
            </Link>
          ) : <span />}
          {proximo ? (
            <Link href={`/ajuda/${proximo.id}`} className="border border-borda bg-white p-4 text-right hover:border-tinta">
              <span className="block font-mono text-xs uppercase tracking-[0.08em] text-suave">Próximo →</span>
              <span className="mt-1 block font-medium">{proximo.titulo}</span>
            </Link>
          ) : (
            <Link href="/ajuda#perguntas" className="border border-borda bg-white p-4 text-right hover:border-tinta">
              <span className="block font-mono text-xs uppercase tracking-[0.08em] text-suave">Fim dos guias →</span>
              <span className="mt-1 block font-medium">Perguntas frequentes</span>
            </Link>
          )}
        </nav>

        <ComoDarOpiniao compacto />

        <DadosEstruturados
          dados={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Central de ajuda", item: new URL("/ajuda", URL_SITE).href },
              { "@type": "ListItem", position: 2, name: guia.titulo, item: new URL(`/ajuda/${guia.id}`, URL_SITE).href },
            ],
          }}
        />
      </main>
      <Rodape />
    </>
  );
}
