import { emReais } from "@/lib/formato";
import type { ResultadoCalculo } from "@/lib/tipos";

/**
 * T66: exemplo de conversa com um assistente de IA conectado ao Calcula Reforma.
 * Os números vêm do porte (o mesmo cálculo do recibo da página inicial), nunca digitados à mão.
 * A pergunta é a do exemplo da pizzaria; a resposta é o que a ferramenta simular_tributos devolve.
 */
export function ConversaIA({ resultado, cidade }: { resultado: ResultadoCalculo; cidade: string }) {
  return (
    <figure className="mx-auto w-full max-w-[27rem] border border-tinta bg-white">
      <p className="flex items-center justify-between border-b border-tinta px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em]">
        <span>Seu assistente de IA</span>
        <span className="text-suave">exemplo</span>
      </p>
      <div className="space-y-4 p-4 text-[15px] leading-relaxed">
        <p className="ml-auto max-w-[85%] bg-fundo px-3.5 py-2.5">
          Tenho uma pizzaria em {cidade}. Quanto de CBS e IBS pago numa venda de R$ 1.000 em janeiro de 2027?
        </p>
        <div className="max-w-[92%]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-suave">usou Calcula Reforma · simular_tributos</p>
          {resultado.ok ? (
            <div className="mt-2 space-y-2">
              <p>
                Pela calculadora oficial, a venda paga <b>{emReais(resultado.total)}</b>: CBS de{" "}
                {emReais(resultado.cbs.valor)} e IBS de {emReais(resultado.ibsTotal)}.
              </p>
              <p className="text-sm text-suave">
                Restaurantes têm redução de {resultado.cbs.reducao.toLocaleString("pt-BR")}%
                {resultado.fundamentacao ? ` (${resultado.fundamentacao} da LC 214/2025)` : ""}. Alíquota da CBS
                {resultado.periodoAliquotas.status === "provisorio"
                  ? " provisória"
                  : resultado.periodoAliquotas.norma
                    ? ` conforme a ${resultado.periodoAliquotas.norma}`
                    : ""}
                , calculadora {resultado.versaoMotor}.
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-suave">A calculadora não calculou este exemplo agora: {resultado.mensagem}</p>
          )}
        </div>
      </div>
      <figcaption className="border-t border-borda px-4 py-2 text-xs text-suave">
        Os números acima são da calculadora, não da IA. A IA só explica.
      </figcaption>
    </figure>
  );
}
