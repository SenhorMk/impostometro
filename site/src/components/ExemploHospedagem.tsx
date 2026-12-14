import Link from "next/link";
import { calcularExemplo, EXEMPLO_PADRAO, explicarReducao } from "@/lib/exemplos";
import { emPercentual, emReais } from "@/lib/formato";

/**
 * Exemplo do artigo de aluguel por temporada: a hospedagem (regras de hotelaria, LC 214, art. 253)
 * calculada pelo porte no build. Nenhum número escrito à mão: se a alíquota mudar, o texto muda junto.
 */
export async function ExemploHospedagem() {
  const r = await calcularExemplo("hotel");
  if (!r.ok) {
    return (
      <p className="mt-6 rounded-md border border-borda bg-white p-4 text-sm text-suave">
        A calculadora oficial não calculou o exemplo de hospedagem: {r.mensagem}
      </p>
    );
  }
  return (
    <div className="mt-6 rounded-md border border-borda bg-white p-5">
      <p className="text-sm font-medium">Exemplo de 2027, calculado pela calculadora</p>
      <p className="mt-2 leading-7">
        Numa hospedagem de {emReais(r.base)} em {EXEMPLO_PADRAO.cidade}: CBS de {emReais(r.cbs.valor)} e IBS de {emReais(r.ibsTotal)}, total de{" "}
        <strong>{emReais(r.total)} ({emPercentual(r.percentualSobreVenda)} do valor)</strong>.
      </p>
      <p className="mt-2 text-sm leading-6 text-suave">
        {explicarReducao(r.cbs.reducao, r.semAliquota)} Fundamento na memória oficial: {r.fundamentacao}. Alíquotas de{" "}
        {r.periodoAliquotas.norma ?? "2027"}, tabela de {r.versaoTabelaAliquotas}, calculadora {r.versaoMotor}. Não inclui Imposto de Renda nem créditos.
      </p>
      <Link href="/imposto-2027/hotel" className="mt-3 inline-block text-sm underline underline-offset-4 hover:text-marca-700">
        Ver a conta completa da hospedagem
      </Link>
    </div>
  );
}
