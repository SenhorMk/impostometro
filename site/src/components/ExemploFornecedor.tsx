import Link from "next/link";
import { calcularExemplo, EXEMPLO_PADRAO } from "@/lib/exemplos";
import { emPercentual, emReais } from "@/lib/formato";

/** Diferença em centavos, para não somar erro de ponto flutuante (os dois valores vêm do porte). */
function menos(a: number, b: number): number {
  return (Math.round(a * 100) - Math.round(b * 100)) / 100;
}

/**
 * Exemplo do guia "crédito depende do fornecedor": uma loja de roupas (alíquota cheia, cClassTrib 000001)
 * compra uma peça por R$ 100 e vende por R$ 200. A CBS das duas notas é calculada pelo porte no build.
 * O crédito do fornecedor do Simples NÃO tem número: depende da faixa do DAS, que a calculadora não faz.
 * Por isso a tabela mostra só os extremos (crédito cheio e crédito nenhum), que saem do porte.
 */
export async function ExemploFornecedor() {
  const [compra, venda] = await Promise.all([calcularExemplo("roupas", 100), calcularExemplo("roupas", 200)]);
  if (!compra.ok || !venda.ok) {
    const motivo = !compra.ok ? compra.mensagem : !venda.ok ? venda.mensagem : "";
    return (
      <p className="mt-6 rounded-md border border-borda bg-white p-4 text-sm text-suave">
        A calculadora oficial não calculou o exemplo da loja de roupas: {motivo}
      </p>
    );
  }
  const creditoCheio = compra.cbs.valor;
  const debito = venda.cbs.valor;
  const pagaComCreditoCheio = menos(debito, creditoCheio);
  const casos = [
    { fornecedor: "Regime regular, nota certa e imposto pago", credito: `${emReais(creditoCheio)} (cheio)`, paga: emReais(pagaComCreditoCheio) },
    {
      fornecedor: "Simples Nacional, com a CBS dentro do DAS",
      credito: `a CBS que ele recolheu no DAS, menor que ${emReais(creditoCheio)} e conforme a faixa dele`,
      paga: `entre ${emReais(pagaComCreditoCheio)} e ${emReais(debito)}`,
    },
    { fornecedor: "Simples Nacional que recolhe CBS e IBS por fora", credito: `${emReais(creditoCheio)} (cheio)`, paga: emReais(pagaComCreditoCheio) },
    { fornecedor: "Sem nota válida ou com o imposto da compra em aberto", credito: `pode ser ${emReais(0)}`, paga: `até ${emReais(debito)}` },
  ];

  return (
    <div className="mt-6 rounded-md border border-borda bg-white p-5">
      <p className="text-sm font-medium">Exemplo de 2027, calculado pela calculadora</p>
      <p className="mt-2 leading-7">
        Uma loja de roupas em {EXEMPLO_PADRAO.cidade} compra uma peça por {emReais(compra.base)}, com {emReais(creditoCheio)} de CBS na nota, e vende
        por {emReais(venda.base)}, com <strong>{emReais(debito)} de CBS</strong> ({emPercentual(venda.cbs.aliquotaEfetiva)}).
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2" aria-label="CBS que a loja paga sobre a venda, conforme o fornecedor">
        {casos.map((caso) => (
          <li key={caso.fornecedor} className="rounded-md border border-borda p-4">
            <p className="font-medium">{caso.fornecedor}</p>
            <p className="mt-2 text-sm text-suave">Crédito de CBS da loja: {caso.credito}</p>
            <p className="mt-1 text-sm">
              CBS que a loja paga na venda: <strong>{caso.paga}</strong>
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm leading-6 text-suave">
        A CBS das duas notas é da calculadora; o que a loja paga é a CBS da venda menos o crédito. O crédito do fornecedor do Simples não tem número aqui porque
        depende da faixa dele no DAS, e este site não calcula o DAS. O exemplo olha só a CBS: o IBS de 2027 é de teste ({emReais(compra.ibsTotal)} na compra e{" "}
        {emReais(venda.ibsTotal)} na venda) e fica de fora para simplificar. Alíquotas de 2027 ({compra.periodoAliquotas.norma ?? "tabela do site"}), tabela de{" "}
        {compra.versaoTabelaAliquotas}, calculadora {compra.versaoMotor}. Não inclui outros custos nem o Imposto de Renda.
      </p>
      <Link href="/#calculadora" className="mt-3 inline-block text-sm underline underline-offset-4 hover:text-marca-700">
        Simular a CBS de uma compra ou venda sua
      </Link>
    </div>
  );
}
