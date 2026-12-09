"use client";

import { PLANOS } from "@/lib/config";
import { AssinaturaConta } from "./AssinaturaConta";
import { Cobrancas } from "./Cobrancas";
import { Bloco, TituloSecao, useConta } from "./PainelConta";

/** Página Assinatura e cobranças: situação do plano, assinar ou cancelar (T14, T37) e as cobranças do Asaas. */
export function AssinaturaPagina() {
  const { usuario, acesso } = useConta();
  return (
    <div className="space-y-6">
      <TituloSecao titulo={acesso?.faseDeTestes ? "Plano" : "Assinatura e cobranças"}>
        {acesso?.faseDeTestes
          ? "Durante a fase de testes, tudo é grátis. Nada é cobrado."
          : "Veja o seu plano, pague, baixe comprovantes e cancele quando quiser, sem falar com ninguém."}
      </TituloSecao>
      <AssinaturaConta usuarioId={usuario.id} acesso={acesso} />
      {acesso?.cancelamentoDisponivel && <Cobrancas />}
      <Bloco titulo={acesso?.faseDeTestes ? "O que está liberado na sua conta" : "O que a assinatura inclui"}>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-suave">
          {PLANOS.assinante.itens.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        {!acesso?.faseDeTestes && (
          <p className="mt-3 text-xs text-suave">
            Pagamento processado pelo Asaas (Pix, cartão ou boleto). Cancelou? O acesso continua até o fim do mês já pago e não há novas
            cobranças.
          </p>
        )}
      </Bloco>
    </div>
  );
}
