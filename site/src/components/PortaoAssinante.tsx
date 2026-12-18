"use client";

/**
 * Porta da importação de notas (T14 + T37). Mostra o que o SERVIDOR decidiu (via /api/acesso):
 * fase de testes (conta logada, tudo liberado), prévia com limite (sem conta), assinante liberado,
 * ou o motivo de não poder e o próximo passo.
 * Esconder o importador aqui é só para orientar: /api/calcular-lote aplica a mesma regra.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAcesso } from "@/lib/acesso-cliente";
import { Importador } from "./Importador";

export function PortaoAssinante() {
  const acesso = useAcesso();
  // O Next guarda a página como estava ao sair (cacheComponents). Voltar pelo botão do navegador mantém a importação;
  // entrar de novo por um link ("Importar notas") começa uma importação nova (18/12/2026).
  const { bfcacheId } = useRouter();

  if (!acesso) return <p className="rounded-2xl border border-borda bg-white p-6 text-center text-suave">Conferindo o seu acesso…</p>;

  if (acesso.situacao === "liberado") return <Importador key={bfcacheId} limiteNotas={acesso.limiteNotas} />;

  if (acesso.situacao === "teste")
    return (
      <>
        <p className="mb-4 rounded-xl border border-marca-200 bg-marca-50 p-3 text-sm text-marca-900" role="note">
          <strong>{acesso.mensagem}</strong> Importe até {acesso.limiteNotas} notas de uma vez, guarde no histórico e baixe o relatório. Achou
          algo estranho?{" "}
          <Link href="/contato#sugestao" className="underline">
            Conte pra gente
          </Link>
          .
        </p>
        <Importador key={bfcacheId} limiteNotas={acesso.limiteNotas} />
      </>
    );

  if (acesso.situacao === "previa")
    return (
      <>
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="note">
          <p>
            <strong>{acesso.mensagem}</strong>
          </p>
          {acesso.proximoPasso && (
            <Link href={acesso.proximoPasso.href} className="mt-2 inline-block font-semibold underline">
              {acesso.proximoPasso.texto}
            </Link>
          )}
        </div>
        <Importador key={bfcacheId} limiteNotas={acesso.limiteNotas} />
      </>
    );

  const titulo =
    acesso.situacao === "entrar" || acesso.situacao === "assinar" ? "Importar notas é para assinantes" : "Importação indisponível agora";
  return (
    <div className="rounded-2xl border border-borda bg-white p-6 text-center">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <p className="mt-2 text-sm text-suave">{acesso.mensagem}</p>
      {acesso.situacao !== "indisponivel" && (
        <p className="mt-2 text-sm text-suave">Com a assinatura, você envia os XMLs do mês e vê a CBS e o IBS de cada item.</p>
      )}
      {acesso.proximoPasso && (
        <Link href={acesso.proximoPasso.href} className="botao-primario mt-5">
          {acesso.proximoPasso.texto}
        </Link>
      )}
    </div>
  );
}
