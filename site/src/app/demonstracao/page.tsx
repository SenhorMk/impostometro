import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { ResultadoLote } from "@/components/ResultadoLote";
import { Rodape } from "@/components/Rodape";
import { montarDemonstracao } from "@/lib/demonstracao";
import { mesLegivel } from "@/lib/preparo";
import { faseDeTestes, modoDeAcesso } from "@/lib/acesso-regras";

// T50: fora do Google até a revisão do T52 (conteúdo próprio, privacidade e valor de busca).
export const metadata: Metadata = {
  title: "Demonstração: um mês de notas calculado",
  description: "Veja como fica o total de CBS e IBS de um mês inteiro de notas, nota por nota, com uma empresa fictícia.",
  robots: { index: false },
};

/**
 * Demonstração pública (T50): um mês fictício de notas, calculado no servidor pelo mesmo caminho
 * da importação (src/lib/demonstracao.ts). Não usa conta, banco, histórico nem cobrança, e não
 * conta como importação no funil.
 */
export default async function PaginaDemonstracao() {
  const d = await montarDemonstracao();
  const periodo = d.cobertura.periodo ?? mesLegivel("2027-01");
  const lidas = d.arquivos - d.naoLidos.length;
  const teste = faseDeTestes(modoDeAcesso());

  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
        <p className="inline-block bg-marcatexto/70 px-2 py-0.5 text-sm font-semibold text-tinta">Empresa fictícia · dados de demonstração</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Um mês de notas, calculado nota por nota</h1>
        <p className="mt-3 text-suave">
          É isto que você vê ao enviar os XMLs do mês: o total de CBS e IBS, cada nota, cada item com a conta aberta e o relatório para o
          contador. Aqui usamos as notas de um mercadinho inventado, de {periodo}, calculadas agora pela mesma calculadora da simulação grátis.
        </p>

        <div className="mt-6 rounded-xl border border-borda bg-white p-4 text-sm">
          <p className="font-medium">O que entrou na conta</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-suave">
            <li>
              {d.arquivos} arquivos enviados, {lidas} notas lidas e <strong className="text-tinta">{d.cobertura.incluidas} incluídas</strong> na soma.
            </li>
            {d.fora.map((f) => (
              <li key={`${f.numero}-${f.explicacao}`}>
                Nota {f.numero} ficou de fora: {f.explicacao}
              </li>
            ))}
            {d.naoLidos.map((n) => (
              <li key={n.arquivo}>
                {n.arquivo} não foi lido: {n.motivo}
              </li>
            ))}
            <li>Itens que a calculadora não calcula aparecem com o motivo e ficam fora da soma. Nenhum número é inventado.</li>
          </ul>
        </div>

        <div className="mt-8">
          <ResultadoLote resultado={d.resultado} notas={d.notas} cobertura={d.cobertura} demonstracao />
        </div>

        <div className="mt-10 rounded-2xl border border-tinta bg-white p-5 sm:p-6">
          <p className="font-serif text-xl font-semibold">Quer ver com as suas vendas?</p>
          <p className="mt-2 text-sm text-suave">
            {teste
              ? "Uma venda por vez é grátis e sem cadastro. Na fase de testes, a importação das notas do mês também é grátis: basta criar a sua conta."
              : "Uma venda por vez é grátis e sem cadastro. A importação das notas do mês faz parte da assinatura."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/#calculadora" className="botao-primario">
              Calcular uma venda grátis
            </Link>
            {teste ? (
              <Link href="/entrar" className="botao-secundario">
                Criar conta grátis e importar as minhas notas
              </Link>
            ) : (
              <Link href="/lista-espera" className="botao-secundario">
                Avise-me quando a assinatura abrir
              </Link>
            )}
          </div>
        </div>
      </main>
      <Rodape />
    </>
  );
}
