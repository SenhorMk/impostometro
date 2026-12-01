"use client";

/**
 * Atividade da conta (T48): os últimos registros da trilha de auditoria da própria pessoa
 * (entradas, saídas, senha, e-mail, empresa, histórico, assinatura, bloqueios).
 * Só leitura: ninguém, nem a própria pessoa, consegue mudar ou apagar um registro. Ficam 6 meses.
 */
import { useEffect, useState } from "react";
import { atividadeImportante, detalheAtividade, tituloAtividade, type Atividade } from "@/lib/atividades";
import { supabase } from "@/lib/supabase-navegador";
import { Bloco, useConta } from "./PainelConta";

const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const POR_PAGINA = 30;

export function AtividadeConta() {
  const { usuario } = useConta();
  const [lista, setLista] = useState<Atividade[] | null | "sem-sql" | "erro">(null);
  const [limite, setLimite] = useState(POR_PAGINA);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const { data, error } = await supabase()!
        .from("registro_atividades")
        .select("criado_em, tipo, resultado, detalhe, ip")
        .order("criado_em", { ascending: false })
        .limit(limite);
      if (!vivo) return;
      // Banco sem o SQL do T48 (tabela não existe): não mostra erro, só avisa.
      if (error) return setLista(error.code === "PGRST205" || error.code === "42P01" ? "sem-sql" : "erro");
      setLista((data ?? []) as Atividade[]);
    })();
    return () => {
      vivo = false;
    };
  }, [usuario.id, limite]);

  return (
    <Bloco titulo="Atividade da conta">
      <p className="mt-1 text-sm text-suave">
        O que aconteceu na sua conta e quando: entradas, senha, e-mail, empresa, histórico e assinatura. Ninguém consegue mudar ou
        apagar estes registros. Ficam 6 meses. A rede aparece sem o último número do IP, de propósito.
      </p>
      {lista === null && <p className="mt-4 text-sm text-suave">Carregando…</p>}
      {lista === "sem-sql" && <p className="mt-4 text-sm text-suave">O registro de atividades ainda está sendo ligado.</p>}
      {lista === "erro" && <p className="mt-4 bg-red-50 p-3 text-sm text-red-800">Não conseguimos carregar a atividade agora.</p>}
      {Array.isArray(lista) && lista.length === 0 && <p className="mt-4 text-sm text-suave">Nada registrado ainda.</p>}
      {Array.isArray(lista) && lista.length > 0 && (
        <>
          <ol className="mt-4 divide-y divide-borda border-y border-borda text-sm">
            {lista.map((a, i) => {
              const detalhe = detalheAtividade(a);
              return (
                <li key={`${a.criado_em}-${i}`} className={`flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5 ${atividadeImportante(a) ? "bg-amber-50 px-2" : ""}`}>
                  <span>
                    <span className="font-medium">{tituloAtividade(a)}</span>
                    {detalhe && <span className="block break-words text-xs text-suave">{detalhe}</span>}
                  </span>
                  <time dateTime={a.criado_em} className="whitespace-nowrap text-suave">
                    {quando.format(new Date(a.criado_em))}
                  </time>
                </li>
              );
            })}
          </ol>
          {lista.length >= limite && (
            <button type="button" className="mt-3 text-sm text-suave underline hover:text-tinta" onClick={() => setLimite((n) => n + POR_PAGINA)}>
              Ver mais
            </button>
          )}
          <p className="mt-3 text-xs text-suave">Não reconhece alguma entrada ou troca? Troque a senha e use &quot;Sair de todos os aparelhos&quot; abaixo.</p>
        </>
      )}
    </Bloco>
  );
}
