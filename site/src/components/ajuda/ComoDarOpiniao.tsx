import Link from "next/link";
import { SITE } from "@/lib/config";

/**
 * T63: como mandar opinião, na central e no fim de cada guia.
 * O e-mail vem de CONTATO_EMAIL (Vercel), a mesma variável do /contato; sem ela, aponta para o contato.
 */
export function ComoDarOpiniao({ compacto = false }: { compacto?: boolean }) {
  const email = process.env.CONTATO_EMAIL?.trim();
  const mailto = email ? `mailto:${email}?subject=${encodeURIComponent(`Opinião sobre o ${SITE.nome}`)}` : null;

  if (compacto) {
    return (
      <aside className="mt-12 border border-borda bg-white p-5 text-sm leading-6 text-suave">
        <p className="font-semibold text-tinta">Travou em algum passo ou achou algo estranho?</p>
        <p className="mt-1">
          Veja as{" "}
          <Link href="/ajuda#perguntas" className="text-marca-700 underline">
            perguntas frequentes
          </Link>{" "}
          ou conte pra gente
          {mailto ? (
            <>
              {" "}em{" "}
              <a href={mailto} className="font-medium text-marca-700 underline">
                {email}
              </a>
            </>
          ) : (
            <>
              {" "}pela{" "}
              <Link href="/contato#sugestao" className="font-medium text-marca-700 underline">
                página de contato
              </Link>
            </>
          )}
          . Recebeu nosso convite para testar? É só responder aquele e-mail.
        </p>
      </aside>
    );
  }

  return (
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
        {mailto ? (
          <li>
            Ou escreva para{" "}
            <a href={mailto} className="font-medium text-marca-700 underline">
              {email}
            </a>
            . Respondemos em até 2 dias úteis.
          </li>
        ) : (
          <li>
            Ou use a página de{" "}
            <Link href="/contato#sugestao" className="font-medium text-marca-700 underline">
              contato
            </Link>
            .
          </li>
        )}
        <li>Diga em que tela estava e o que esperava ver. Um print ajuda muito.</li>
        <li>
          Para um valor estranho, mande o código do produto (NCM ou NBS), a classificação, o valor e a cidade.{" "}
          <strong className="text-tinta">Não mande XML, CPF nem dados de clientes.</strong>
        </li>
      </ul>
    </section>
  );
}
