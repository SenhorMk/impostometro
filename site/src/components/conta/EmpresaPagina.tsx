"use client";

import { FormEmpresa } from "./EmpresaConta";
import { Bloco, TituloSecao, useConta } from "./PainelConta";

/** Página Empresa da conta: o formulário (T15) e por que pedimos cada dado. */
export function EmpresaConta() {
  const { usuario } = useConta();
  return (
    <div className="space-y-6">
      <TituloSecao titulo="Empresa">
        A cidade e o regime entram sozinhos nos cálculos. CNPJ e razão social são opcionais e só aparecem nos seus relatórios.
      </TituloSecao>
      <FormEmpresa usuarioId={usuario.id} />
      <Bloco titulo="Por que pedimos isso">
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-suave">
          <li>A cidade define o IBS municipal e estadual de cada venda.</li>
          <li>O regime avisa quando a calculadora oficial ainda não cobre o seu caso (Simples Nacional e MEI).</li>
          <li>Nada disso é compartilhado. Você pode mudar ou apagar quando quiser.</li>
        </ul>
      </Bloco>
    </div>
  );
}
