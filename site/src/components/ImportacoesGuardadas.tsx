"use client";

/**
 * "Suas importações guardadas" (18/12/2026), no começo de /importar para quem está logado.
 * Antes, quem voltava para a página não via as importações anteriores nem sabia que elas estavam
 * no histórico. Aqui aparecem as últimas, cada uma com o link que abre o resultado guardado
 * no histórico (/conta/historico?abrir=...). Só lê o que a própria conta guardou (RLS no banco).
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CalculoSalvo } from "@/lib/historico";
import { listarHistorico } from "@/lib/historico-navegador";
import { useEmpresas } from "@/lib/empresas-navegador";
import { dataBR, emReais } from "@/lib/formato";
import { useSessao } from "@/lib/sessao";

/** Quantas importações mostrar aqui (o resto fica no histórico). */
const QUANTAS = 5;

const reais = (centavos: number) => emReais(centavos / 100);
const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export function ImportacoesGuardadas() {
  const sessao = useSessao();
  const usuario = sessao.configurado ? sessao.usuario : null;
  const empresas = useEmpresas(usuario?.id ?? null);
  const [lista, setLista] = useState<{ dono: string; itens: CalculoSalvo[] } | { dono: string; erro: true } | null>(null);

  useEffect(() => {
    if (!usuario) return;
    let vivo = true;
    // Lê só as mais recentes: a lista completa fica no histórico.
    listarHistorico(60).then(
      ({ itens }) => vivo && setLista({ dono: usuario.id, itens: itens.filter((c) => c.origem === "xml").slice(0, QUANTAS) }),
      () => vivo && setLista({ dono: usuario.id, erro: true }),
    );
    return () => {
      vivo = false;
    };
  }, [usuario]);

  if (!usuario) return null;
  const carregada = lista && lista.dono === usuario.id ? lista : null;
  const nomeDe = (id: string | null | undefined) => empresas.empresas.find((e) => e.id === id)?.apelido;

  return (
    <section aria-labelledby="importacoes-guardadas" className="border border-borda bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="importacoes-guardadas" className="text-lg font-semibold">
          Suas importações guardadas
        </h2>
        <Link href="/conta/historico" className="text-sm font-medium text-marca-700 underline">
          Ver todo o histórico
        </Link>
      </div>
      <p className="mt-1 text-sm text-suave">Cada importação calculada fica guardada sozinha no histórico da conta. Para começar outra, escolha os arquivos acima.</p>
      {!carregada ? (
        <p className="mt-3 text-sm text-suave" role="status">
          Carregando…
        </p>
      ) : "erro" in carregada ? (
        <p className="mt-3 text-sm text-suave">Não conseguimos carregar as importações agora. Elas continuam no histórico da conta.</p>
      ) : carregada.itens.length === 0 ? (
        <p className="mt-3 text-sm text-suave">Nenhuma importação ainda. A primeira que você calcular aparece aqui.</p>
      ) : (
        <ul className="mt-3 divide-y divide-borda border-y border-borda">
          {carregada.itens.map((c) => {
            const empresa = nomeDe(c.empresa_id);
            return (
              <li key={c.id}>
                <Link
                  href={`/conta/historico?abrir=${encodeURIComponent(c.id)}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 hover:bg-fundo sm:px-2"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{c.titulo}</span>
                    <span className="block text-xs text-suave">
                      {empresa ? `${empresa} · ` : ""}
                      {c.periodo_inicio ? `vendas de ${dataBR(c.periodo_inicio)}` : `feito em ${quando.format(new Date(c.criado_em))}`}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 text-sm">
                    <span className="font-semibold">{reais(c.cbs_centavos + c.ibs_centavos)}</span>
                    <span className="font-medium text-marca-700 underline">Abrir</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
