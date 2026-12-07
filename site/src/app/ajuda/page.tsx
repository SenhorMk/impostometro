import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { AbrirPergunta } from "@/components/ajuda/AbrirPergunta";
import { DadosEstruturados } from "@/components/DadosEstruturados";
import { Rodape } from "@/components/Rodape";
import { GUIAS, PERGUNTAS, type Guia } from "@/dados/ajuda";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Central de ajuda: como usar a calculadora de CBS e IBS",
  description: `Passo a passo com as telas do ${SITE.nome}: simular uma venda, preencher pela foto da nota, importar XML, relatório para o contador, várias empresas, painel do mês e perguntas frequentes.`,
  alternates: { canonical: "/ajuda" },
};

/**
 * Central de ajuda (T63). O conteúdo fica em src/dados/ajuda.ts; aqui só a página.
 * O e-mail de feedback vem de CONTATO_EMAIL (Vercel), o mesmo da página /contato: nenhuma variável nova.
 */
export default function Ajuda() {
  const email = process.env.CONTATO_EMAIL?.trim();
  const pessoa = GUIAS.filter((g) => g.publico !== "contador");
  const contador = GUIAS.filter((g) => g.publico !== "pessoa");

  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-16">
        <p className="rotulo-secao">Central de ajuda</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Como usar o {SITE.nome}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-suave">
          Um passo a passo curto para cada função, com as telas do site. Não precisa saber de imposto: comece pelo caminho que parece com você.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <Caminho
            titulo="Tenho um pequeno negócio ou vou precisar de CNPJ"
            texto="Autônomo, quem vende por conta própria, aluga imóvel ou trabalha com aplicativo."
            guias={pessoa}
          />
          <Caminho
            titulo="Sou contador ou cuido das notas da empresa"
            texto="Importar as notas do mês, separar por cliente e levar o relatório."
            guias={contador}
          />
        </div>

        <nav aria-label="Todos os guias" className="mt-10 border-y border-borda py-5">
          <p className="text-sm font-semibold">Todos os guias</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-marca-800">
            {GUIAS.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} className="underline underline-offset-4">{g.titulo}</a>
              </li>
            ))}
            <li><a href="#perguntas" className="underline underline-offset-4">Perguntas frequentes</a></li>
            <li><a href="#feedback" className="underline underline-offset-4">Como dar sua opinião</a></li>
          </ul>
        </nav>

        {GUIAS.map((g, i) => (
          <SecaoGuia key={g.id} guia={g} numero={i + 1} />
        ))}

        <section id="perguntas" aria-labelledby="perguntas-titulo" className="mt-16 scroll-mt-24 border-t border-tinta pt-10">
          <h2 id="perguntas-titulo" className="font-serif text-3xl font-semibold">Perguntas frequentes</h2>
          <div className="mt-6 divide-y divide-borda border-y border-borda">
            {PERGUNTAS.map((p) => (
              <details key={p.id} id={p.id} className="group scroll-mt-24 py-4">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-medium">
                  {p.pergunta}
                  <span aria-hidden className="text-suave transition group-open:rotate-45">+</span>
                </summary>
                <div className="mt-3 max-w-3xl space-y-3 leading-7 text-suave">
                  {p.resposta.map((r) => <p key={r}>{r}</p>)}
                  {p.link && (
                    <p>
                      <Link href={p.link.href} className="font-medium text-marca-700 underline">{p.link.rotulo}</Link>
                    </p>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>

        <section id="feedback" aria-labelledby="feedback-titulo" className="mt-16 scroll-mt-24 border border-tinta bg-white p-6 sm:p-8">
          <h2 id="feedback-titulo" className="font-serif text-3xl font-semibold">Como dar sua opinião</h2>
          <p className="mt-3 max-w-2xl leading-7 text-suave">
            Achou uma tela confusa, um valor estranho ou sentiu falta de alguma coisa? Conte pra gente: cada mensagem é lida e ajuda a decidir o que melhorar
            primeiro.
          </p>
          <ul className="mt-4 max-w-2xl list-disc space-y-2 pl-5 leading-7 text-suave">
            <li>
              <strong className="text-tinta">Recebeu nosso convite para testar?</strong> É só responder aquele mesmo e-mail.
            </li>
            {email ? (
              <li>
                Ou escreva para{" "}
                <a href={`mailto:${email}?subject=${encodeURIComponent(`Opinião sobre o ${SITE.nome}`)}`} className="font-medium text-marca-700 underline">
                  {email}
                </a>
                . Respondemos em até 2 dias úteis.
              </li>
            ) : (
              <li>
                Ou use a página de <Link href="/contato#sugestao" className="font-medium text-marca-700 underline">contato</Link>.
              </li>
            )}
            <li>Diga em que tela estava e o que esperava ver. Um print ajuda muito.</li>
            <li>
              Para um valor estranho, mande o código do produto (NCM ou NBS), a classificação, o valor e a cidade.{" "}
              <strong className="text-tinta">Não mande XML, CPF nem dados de clientes.</strong>
            </li>
          </ul>
        </section>

        <AbrirPergunta />
        <DadosEstruturados
          dados={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: PERGUNTAS.map((p) => ({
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

function Caminho({ titulo, texto, guias }: { titulo: string; texto: string; guias: Guia[] }) {
  return (
    <div className="border border-tinta bg-white p-5 sm:p-6">
      <h2 className="text-lg font-semibold leading-snug">{titulo}</h2>
      <p className="mt-1 text-sm text-suave">{texto}</p>
      <ol className="mt-4 space-y-2 text-sm">
        {guias.map((g) => (
          <li key={g.id}>
            <a href={`#${g.id}`} className="text-marca-800 underline underline-offset-4">{g.titulo}</a>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SecaoGuia({ guia, numero }: { guia: Guia; numero: number }) {
  return (
    <section id={guia.id} aria-labelledby={`${guia.id}-titulo`} className="mt-16 scroll-mt-24 border-t border-tinta pt-10">
      <p className="font-mono text-xs uppercase tracking-[0.1em] text-suave">Guia {numero}</p>
      <h2 id={`${guia.id}-titulo`} className="mt-1 font-serif text-3xl font-semibold leading-tight">{guia.titulo}</h2>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-suave">{guia.resumo}</p>
      <p className="mt-3 inline-block bg-marca-50 px-2.5 py-1 text-sm text-marca-900">{guia.acesso}</p>

      <div className={guia.imagens.length > 0 ? "mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]" : "mt-6"}>
        <div>
          <ol className="space-y-4">
            {guia.passos.map((passo, i) => (
              <li key={passo} className="flex gap-3 leading-7">
                <span aria-hidden className="flex size-7 shrink-0 items-center justify-center bg-tinta font-mono text-sm text-papel">{i + 1}</span>
                <span>{passo}</span>
              </li>
            ))}
          </ol>
          {guia.dicas && (
            <div className="mt-6 border-l-2 border-tinta pl-4 text-sm leading-6 text-suave">
              <p className="font-semibold text-tinta">Dicas</p>
              <ul className="mt-1 list-disc space-y-1.5 pl-5">
                {guia.dicas.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
          )}
          <Link href={guia.ir.href} className="botao-primario mt-6 inline-flex">{guia.ir.rotulo}</Link>
        </div>
        {guia.imagens.length > 0 && (
          <div className={`grid gap-4 lg:grid-cols-1 ${guia.imagens.length > 1 ? "grid-cols-2" : ""}`}>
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
                    className="max-h-[22rem] w-full border sm:max-h-[30rem] lg:max-h-[36rem] border-borda bg-white object-cover object-top shadow-sm"
                  />
                </a>
                <figcaption className="mt-2 text-xs leading-5 text-suave max-sm:line-clamp-3">{im.alt}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
