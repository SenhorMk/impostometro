"use client";

/**
 * Visão geral da conta (01/12/2026): a situação do plano, da empresa e do histórico num relance,
 * o que falta fazer e os atalhos para calcular. Só lê (RLS: cada conta vê as próprias linhas).
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { temAcesso, type Assinatura } from "@/lib/assinatura";
import { REGIMES, type Empresa } from "@/lib/contas";
import { dataBR } from "@/lib/formato";
import { supabase } from "@/lib/supabase-navegador";
import { useTemSenha } from "@/lib/tem-senha";
import { TituloSecao, useConta } from "./PainelConta";

const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });

type Resumo = {
  empresa: (Empresa & { cidade: string | null }) | null;
  assinatura: Assinatura | null;
  calculos: number;
  ultimo: string | null;
};

export function VisaoGeral() {
  const { usuario, acesso } = useConta();
  const temSenha = useTemSenha(usuario.id);
  const [resumo, setResumo] = useState<Resumo | null | "erro">(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const sb = supabase()!;
      const [emp, ass, calc] = await Promise.all([
        sb.from("empresas").select("uf, municipio, regime, cnpj, razao_social").eq("usuario_id", usuario.id).maybeSingle(),
        sb.from("assinaturas").select("status, valido_ate").eq("usuario_id", usuario.id).maybeSingle(),
        sb.from("calculos").select("criado_em", { count: "exact" }).order("criado_em", { ascending: false }).limit(1),
      ]);
      if (emp.error || ass.error || calc.error) return vivo && setResumo("erro");
      const empresa = emp.data as Empresa | null;
      let cidade: string | null = null;
      if (empresa) {
        try {
          const lista: [number, string][] = await (await fetch(`/api/municipios?uf=${empresa.uf}`)).json();
          cidade = lista.find(([c]) => c === empresa.municipio)?.[1] ?? null;
        } catch {
          /* sem o nome da cidade, mostra só o estado */
        }
      }
      if (!vivo) return;
      setResumo({
        empresa: empresa ? { ...empresa, cidade } : null,
        assinatura: (ass.data as Assinatura | null) ?? null,
        calculos: calc.count ?? calc.data?.length ?? 0,
        ultimo: (calc.data?.[0] as { criado_em?: string } | undefined)?.criado_em ?? null,
      });
    })();
    return () => {
      vivo = false;
    };
  }, [usuario.id]);

  const r = resumo && resumo !== "erro" ? resumo : null;
  const assinante = r ? temAcesso(r.assinatura) : false;
  const plano = !acesso
    ? "…"
    : assinante
      ? r?.assinatura?.status === "cancelada"
        ? "Assinante até o fim do mês pago"
        : "Assinante"
      : r?.assinatura?.status === "pendente"
        ? "Esperando o pagamento"
        : acesso.situacao === "previa"
          ? "Prévia grátis"
          : "Grátis";
  const planoDetalhe = !acesso
    ? ""
    : assinante && r?.assinatura?.valido_ate
      ? `Acesso até ${dataBR(r.assinatura.valido_ate)}.`
      : acesso.situacao === "previa"
        ? `Importação de até ${acesso.limiteNotas} notas por vez, até a assinatura abrir.`
        : acesso.vendeAssinatura
          ? "Simulação grátis. Assine para importar as notas do mês."
          : "Simulação de uma venda grátis.";

  // Passos que ajudam a tirar proveito da conta. Só aparecem os que ainda faltam.
  type Passo = { texto: string; href: string; acao: string };
  const passos: Passo[] = r
    ? ([
        !r.empresa && { texto: "Informe a cidade e o regime da empresa", href: "/conta/empresa", acao: "Preencher" },
        temSenha === false && { texto: "Crie uma senha: a conta foi criada pelo link do e-mail ou pelo Google e ainda não tem uma", href: "/conta/seguranca", acao: "Criar senha" },
        r.calculos === 0 && { texto: "Faça o primeiro cálculo: ele fica guardado no histórico", href: "/#calculadora", acao: "Calcular" },
        acesso?.vendeAssinatura && !assinante && r.assinatura?.status !== "pendente" && {
          texto: "Assine para importar o XML de todas as notas do mês",
          href: "/conta/assinatura",
          acao: "Ver plano",
        },
      ] as (Passo | false | undefined)[]).filter((p): p is Passo => Boolean(p))
    : [];

  return (
    <div className="space-y-6">
      <TituloSecao titulo="Visão geral">
        Tudo o que é seu num lugar só: empresa, plano, cálculos guardados, senha e dados.
      </TituloSecao>

      {resumo === "erro" && (
        <p className="bg-red-50 p-4 text-sm text-red-800" role="alert">
          Não conseguimos carregar o resumo agora. Recarregue a página.
        </p>
      )}

      <div className="grid gap-px border border-borda bg-borda sm:grid-cols-3">
        <Quadro rotulo="Plano" valor={plano} detalhe={planoDetalhe} href="/conta/assinatura" acao="Assinatura e cobranças" />
        <Quadro
          rotulo="Empresa"
          valor={!r ? "…" : r.empresa ? (r.empresa.razao_social ?? `${r.empresa.cidade ?? ""}${r.empresa.cidade ? " – " : ""}${r.empresa.uf}`) : "Não informada"}
          detalhe={
            !r
              ? ""
              : r.empresa
                ? `${r.empresa.razao_social && r.empresa.cidade ? `${r.empresa.cidade} – ${r.empresa.uf} · ` : ""}${REGIMES.find((x) => x.valor === r.empresa!.regime)?.nome ?? ""}`
                : "Informe uma vez e use em todos os cálculos."
          }
          href="/conta/empresa"
          acao={r?.empresa ? "Editar empresa" : "Preencher empresa"}
        />
        <Quadro
          rotulo="Histórico"
          valor={!r ? "…" : r.calculos === 0 ? "Nenhum cálculo" : `${r.calculos} ${r.calculos === 1 ? "cálculo guardado" : "cálculos guardados"}`}
          detalhe={r?.ultimo ? `Último em ${quando.format(new Date(r.ultimo))}.` : "Cada cálculo feito com a conta aberta fica guardado."}
          href="/conta/historico"
          acao="Ver histórico"
        />
      </div>

      {passos.length > 0 && (
        <section className="border border-tinta bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold">O que falta</h2>
          <ol className="mt-3 divide-y divide-borda">
            {passos.map((p, i) => (
              <li key={p.href} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="flex items-baseline gap-3 text-sm">
                  <span className="font-mono text-xs text-suave">{String(i + 1).padStart(2, "0")}</span>
                  {p.texto}
                </span>
                <Link href={p.href} className="botao-secundario px-4 py-2 text-sm">
                  {p.acao}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="border border-borda bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Calcular</h2>
        <p className="mt-1 text-sm text-suave">Simule uma venda ou envie os XMLs das notas do mês e veja a CBS e o IBS de cada item.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/#calculadora" className="botao-primario">
            Simular uma venda
          </Link>
          <Link href="/importar" className="botao-secundario">
            Importar notas (XML)
          </Link>
          <Link href="/conta/painel" className="botao-secundario">
            Painel do mês
          </Link>
        </div>
      </section>

      <div className="grid gap-px border border-borda bg-borda sm:grid-cols-2">
        <Link href="/conta/seguranca" className="block bg-white p-5 transition hover:bg-fundo">
          <p className="font-semibold">Acesso e segurança →</p>
          <p className="mt-1 text-sm text-suave">E-mail, senha, formas de entrar e sair de todos os aparelhos.</p>
        </Link>
        <Link href="/conta/privacidade" className="block bg-white p-5 transition hover:bg-fundo">
          <p className="font-semibold">Privacidade e dados →</p>
          <p className="mt-1 text-sm text-suave">Termos aceitos, baixar meus dados e apagar a conta.</p>
        </Link>
      </div>
    </div>
  );
}

function Quadro({ rotulo, valor, detalhe, href, acao }: { rotulo: string; valor: string; detalhe: string; href: string; acao: string }) {
  return (
    <div className="flex flex-col bg-white p-5">
      <p className="rotulo-secao">{rotulo}</p>
      <p className="mt-2 font-serif text-xl font-semibold leading-snug">{valor}</p>
      <p className="mt-1 flex-1 text-sm text-suave">{detalhe}</p>
      <Link href={href} className="mt-4 text-sm font-medium text-marca-700 underline hover:text-tinta">
        {acao}
      </Link>
    </div>
  );
}
