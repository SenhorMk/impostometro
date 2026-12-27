import type { Metadata } from "next";
import Link from "next/link";
import { PaginaConteudo } from "@/components/Conteudo";
import { produtosComSeletivo } from "@/lib/imposto-seletivo-lista";
import { CLASSIFICACAO_IS_REVENDA } from "@/lib/imposto-seletivo";
import { REPOSITORIO_CALCULADORA, versao } from "@/motor/versao";

export const metadata: Metadata = {
  title: "Imposto Seletivo 2027: quais produtos pagam e quem paga",
  description:
    "Bebidas, cigarros, veículos e bens minerais têm Imposto Seletivo a partir de 2027. Veja a lista oficial de produtos por NCM, quem paga e como fica a CBS e o IBS na revenda.",
  alternates: { canonical: "/imposto-seletivo" },
};

const FONTES_IS = [
  { titulo: "MP 1.399/2026, que fixa as alíquotas do Imposto Seletivo para 2027 (Congresso Nacional)", url: "https://www.congressonacional.leg.br/materias/medidas-provisorias/-/mpv/176208" },
  { titulo: "Fenacon: medida provisória regulamenta o Imposto Seletivo para 2027", url: "https://fenacon.org.br/reforma-tributaria/medida-provisoria-regulamenta-o-imposto-seletivo-para-2027/" },
  { titulo: "Câmara, 09/12/2026: aprovado o PL 6.155/2026, que incorporou a MP do Imposto Seletivo", url: "https://www.camara.leg.br/noticias/1328054-camara-aprova-projeto-do-ajuste-fiscal-que-taxa-big-techs-e-rejeita-liberacao-de-cigarros-eletronicos" },
  { titulo: "Senado Federal, tramitação do PL 6.155/2026: remetido à sanção em 11/12/2026", url: "https://www25.senado.leg.br/web/atividade/materias/-/materia/176914" },
  { titulo: "Agência Senado, 11/12/2026: Congresso promulga a Emenda Constitucional 143/2026 (IPI mantido até o Imposto Seletivo entrar em vigor)", url: "https://www12.senado.leg.br/noticias/materias/2026/12/11/congresso-promulga-emenda-do-ajuste-que-pode-poupar-r-1-trilhao-em-10-anos" },
  { titulo: "LC 214/2025 (Livro II: Imposto Seletivo), texto atualizado", url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm" },
];

/** "Posição › meio › folha" → folha em destaque e o resto como contexto. */
function partes(descricao: string) {
  const p = descricao.split(" › ");
  return { folha: p.at(-1) ?? descricao, contexto: p.slice(0, -1).join(" › ") };
}

const ncmFormatado = (n: string) => `${n.slice(0, 4)}.${n.slice(4, 6)}.${n.slice(6)}`;

export default function ImpostoSeletivo() {
  const grupos = produtosComSeletivo();
  const total = grupos.reduce((s, g) => s + g.produtos.length, 0);
  const v = versao();
  const publicada = grupos.some((g) => g.produtos.some((p) => p.aliquotaPublicada));

  return (
    <PaginaConteudo
      titulo="Imposto Seletivo em 2027"
      descricao="O imposto federal sobre bebidas, cigarros, veículos e bens minerais. Quem paga, quais produtos entram e o que o Calcula Reforma já calcula."
    >
      <div className="mt-8 rounded-md border border-tinta bg-marcatexto/30 p-5 text-sm leading-relaxed">
        <p className="font-semibold">Como o site trata o Imposto Seletivo hoje</p>
        {publicada ? (
          <p className="mt-2">A calculadora oficial da Receita (versão {v.versaoApp}) já traz alíquotas do Imposto Seletivo. Estamos atualizando o site para calcular também para quem fabrica ou importa.</p>
        ) : (
          <p className="mt-2">
            A calculadora oficial da Receita (versão {v.versaoApp}, tabelas {v.versaoDb}) já sabe <strong>quais</strong> produtos têm Imposto Seletivo, mas ainda está{" "}
            <strong>sem as alíquotas</strong>. Então:
          </p>
        )}
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>Você revende</strong> (comprou pronto e vende, como mercado, bar, distribuidora ou loja de carros): calculamos a CBS e o IBS normalmente. O Imposto Seletivo já foi pago antes e não é cobrado de novo nessa venda.
          </li>
          <li>
            <strong>Você fabrica, extrai ou importa:</strong> mostramos &quot;não calculado&quot;. O Imposto Seletivo entra na base da CBS e do IBS, e sem a alíquota oficial nenhum dos três sai certo. Não colocamos número inventado.
          </li>
        </ul>
      </div>

      <section className="mt-10 space-y-4 leading-7">
        <h2 className="font-serif text-2xl font-semibold">O que é</h2>
        <p className="text-suave">
          O Imposto Seletivo (IS) é um imposto federal da reforma tributária sobre bens prejudiciais à saúde ou ao meio ambiente. A cobrança começa em 1º de março de 2027 e substitui parte do IPI. A Medida Provisória 1.399/2026 marcava 2 de fevereiro, mas uma decisão do STF de 21/12/2026 adiou o início da CBS, do IBS e do Imposto Seletivo para 1º de março. Até lá, a Emenda Constitucional 143/2026, promulgada em 11/12/2026, mantém o IPI sobre esses produtos. Não é a CBS nem o IBS: é cobrado à parte, uma vez só, no começo da cadeia.
        </p>

        <h2 className="pt-4 font-serif text-2xl font-semibold">Quem paga</h2>
        <p className="text-suave">Pela tabela oficial de classificações da calculadora da Receita, o Imposto Seletivo é cobrado em situações como:</p>
        <ul className="list-disc space-y-1 pl-5 text-suave">
          <li>primeiro fornecimento do bem, a qualquer título (em geral, a venda do fabricante);</li>
          <li>importação;</li>
          <li>arrematação em leilão público;</li>
          <li>consumo ou incorporação ao ativo pelo próprio fabricante;</li>
          <li>primeiro fornecimento de bem mineral extraído.</li>
        </ul>
        <p className="text-suave">
          Na revenda, a classificação oficial é a <strong>{CLASSIFICACAO_IS_REVENDA}</strong>, &quot;venda de bem ou serviço tributado pelo IS em operação anterior&quot;, que é de não ocorrência: não há Imposto Seletivo nessa venda. Exportação é imune.
        </p>

        <h2 className="pt-4 font-serif text-2xl font-semibold">Quanto é</h2>
        <p className="text-suave">
          As alíquotas de 2027 foram fixadas pela Medida Provisória 1.399/2026. Segundo a Fenacon, em 2027 elas repetem as alíquotas atuais do IPI para carros, aeronaves, embarcações, cigarros e bebidas, e os bens minerais extraídos até o fim de 2027 têm alíquota zero. O texto da MP foi incluído no PL 6.155/2026, que o Congresso terminou de votar em 11/12/2026 (Senado em 10/12, Câmara confirmou em 11/12) e foi enviado à sanção do Presidente, que tem até 04/01/2027 para sancionar ou vetar. Até a lei sair, valem as regras da MP.
        </p>
        <p className="text-suave">
          Não mostramos as alíquotas da MP aqui porque o site só usa números que passaram pela calculadora oficial. Assim que a Receita publicar uma versão da calculadora com elas, o site passa a calcular o Imposto Seletivo também para quem fabrica.
        </p>

        <h2 className="pt-4 font-serif text-2xl font-semibold">Vai ficar mais caro? E o IPI?</h2>
        <p className="text-suave">
          Não automaticamente em 2027. Segundo a Fenacon, as alíquotas da MP repetem as do IPI atual para carros, cigarros e bebidas. Por isso, neste primeiro ano, trocar um imposto pelo outro não deve, sozinho, encarecer esses produtos. Para os anos seguintes, depende das alíquotas que forem fixadas.
        </p>
        <p className="text-suave">
          Ao mesmo tempo, a partir de 2027 o IPI fica com alíquota zero para quase todos os produtos. A exceção são os produtos com industrialização incentivada na Zona Franca de Manaus. Nos produtos do Seletivo, o IPI continua até o Seletivo começar (Emenda Constitucional 143/2026) (<a href="https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/entenda" className="underline underline-offset-4">Receita Federal: entenda a reforma</a>).
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold">Produtos com Imposto Seletivo ({total} códigos NCM)</h2>
        <p className="mt-2 text-sm leading-relaxed text-suave">
          Lista tirada da tabela oficial da calculadora da Receita, versão {v.versaoApp} (
          <a href={REPOSITORIO_CALCULADORA} className="underline underline-offset-4">código no GitHub</a>). Se o NCM do seu produto está aqui, ele tem Imposto Seletivo.
        </p>
        <div className="mt-5 space-y-3">
          {grupos.map((g) => (
            <details key={g.id} id={g.id} className="scroll-mt-24 rounded-md border border-borda bg-white">
              <summary className="cursor-pointer px-4 py-3 font-medium">
                {g.nome} <span className="text-sm font-normal text-suave">({g.produtos.length})</span>
              </summary>
              <ul className="divide-y divide-borda border-t border-borda text-sm">
                {g.produtos.map((p) => {
                  const { folha, contexto } = partes(p.descricao);
                  return (
                    <li key={p.ncm} className="flex gap-3 px-4 py-2.5">
                      <span className="shrink-0 font-mono text-xs leading-6 text-suave">{ncmFormatado(p.ncm)}</span>
                      <span>
                        {folha}
                        {contexto && <span className="block text-xs text-suave">{contexto}</span>}
                        {p.tipos.includes("ad rem") && <span className="block text-xs text-suave">Também tem parcela fixa por unidade (alíquota ad rem).</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold">Fontes</h2>
        <ul className="mt-3 space-y-2 text-sm text-suave">
          {FONTES_IS.map((f) => (
            <li key={f.url}>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-marca-700">{f.titulo}</a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-suave">
          Vende um desses produtos? <Link href="/#calculadora" className="underline underline-offset-4">Simule a CBS e o IBS da revenda</Link> ou importe o XML das notas: itens com CFOP de revenda (como 5102 e 5405) são calculados.
        </p>
      </section>
    </PaginaConteudo>
  );
}
