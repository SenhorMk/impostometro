import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { PortaoAssinante } from "@/components/PortaoAssinante";
import { Rodape } from "@/components/Rodape";
import { faseDeTestes, modoDeAcesso } from "@/lib/acesso-regras";

// Área de assinante (T16/T17). Quem pode importar é decidido no servidor (T37, docs/acesso.md). Fora do Google.
export const metadata: Metadata = {
  title: "Importar notas (XML)",
  robots: { index: false },
};

export default function Importar() {
  // Lido no build, como o resto da configuração: mudar MODO_ACESSO na Vercel só vale após um novo deploy.
  const teste = faseDeTestes(modoDeAcesso());
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
        <p className="text-sm font-medium text-marca-700">{teste ? "Fase de testes · grátis com a sua conta" : "Área de assinante"}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">CBS e IBS das notas do mês</h1>
        <p className="mt-2 text-suave">
          Envie os XMLs das suas notas de venda (NF-e e NFC-e) e de serviço (NFS-e do padrão nacional) e veja o imposto da reforma em cada item, calculado pela
          calculadora oficial da Receita.
        </p>
        <p className="mt-3 rounded-xl bg-marca-50 p-3 text-sm text-marca-900">
          O arquivo da nota é lido aqui no seu navegador e não é enviado para nós. Para a conta, usamos só NCM (ou NBS, no serviço), valor,
          quantidade, classificação, data e cidade de cada item. Nome, CPF e endereço do seu cliente são ignorados. Com
          login, o resultado fica no histórico da sua conta (com a descrição dos produtos e a descrição oficial dos serviços) e você pode apagar quando quiser.
        </p>
        <div className="mt-3 rounded-xl border border-borda bg-white p-3 text-sm">
          <p className="font-medium">Antes de enviar: o que esta importação cobre</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-suave">
            <li>
              Empresas do <strong className="text-tinta">regime regular</strong> (lucro real ou presumido). Simples Nacional e MEI ainda não: a
              calculadora oficial do Simples só cobre a primeira faixa.
            </li>
            <li>
              Notas de <strong className="text-tinta">venda</strong>: NF-e (modelo 55) e NFC-e (modelo 65), em .xml ou num .zip.
            </li>
            <li>
              Notas de <strong className="text-tinta">serviço</strong>: NFS-e do padrão nacional (o XML baixado no Emissor Nacional, em nfse.gov.br). NFS-e no
              modelo próprio da prefeitura ainda não.
            </li>
            <li>Ficam de fora, com o motivo na tela: notas de compra (entrada), devoluções, NFS-e fora do padrão nacional, canceladas e denegadas.</li>
            <li>O resultado é uma simulação com a calculadora oficial, não a apuração do mês.</li>
          </ul>
          <p className="mt-2 text-suave">
            Primeira vez?{" "}
            <Link href="/ajuda/importar" className="font-medium text-marca-700 underline">
              Veja o passo a passo com as telas
            </Link>{" "}
            e onde achar os XMLs.
          </p>
        </div>
        <div className="mt-8">
          <PortaoAssinante />
        </div>
      </main>
      <Rodape />
    </>
  );
}
