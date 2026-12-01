"use client";

/**
 * Privacidade e dados (LGPD, T41, reunido na área da conta em 01/12/2026): termos aceitos e quando,
 * "Baixar meus dados", o que fica só neste navegador (com botão para limpar) e apagar a conta.
 * O que cada dado é, por que existe e por quanto tempo fica: site/src/lib/privacidade.ts.
 */
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { VERSAO_TERMOS } from "@/lib/contas";
import { CHAVES_NAVEGADOR, chaveDoItem } from "@/lib/privacidade";
import { supabase } from "@/lib/supabase-navegador";
import { ApagarConta } from "./ApagarConta";
import { MeusDados } from "./MeusDados";
import { Bloco, TituloSecao, useConta } from "./PainelConta";

const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export function PrivacidadeConta() {
  const { usuario, acesso } = useConta();
  return (
    <div className="space-y-6">
      <TituloSecao titulo="Privacidade e dados">
        Os seus direitos pela LGPD, aqui mesmo: ver o que você aceitou, baixar uma cópia dos seus dados, limpar este navegador e apagar
        a conta. Os detalhes de cada dado estão na{" "}
        <Link href="/privacidade" className="text-marca-700 underline">
          política de privacidade
        </Link>
        .
      </TituloSecao>
      <Aceites />
      <MeusDados usuario={usuario} />
      <NesteNavegador />
      <ApagarConta acesso={acesso} usuarioId={usuario.id} />
    </div>
  );
}

function Aceites() {
  const { usuario } = useConta();
  const [lista, setLista] = useState<{ versao: string; aceito_em: string }[] | null | "erro">(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const sb = supabase()!;
      const r = await sb.from("aceites_termos").select("versao, aceito_em").order("aceito_em", { ascending: false }).limit(20);
      if (!r.error) return vivo && setLista(r.data ?? []);
      // Banco sem o SQL da LGPD: mostra só o primeiro aceite, que fica no perfil.
      const p = await sb.from("perfis").select("termos_versao, termos_aceitos_em").eq("usuario_id", usuario.id).maybeSingle();
      if (!vivo) return;
      if (p.error) return setLista("erro");
      setLista(p.data ? [{ versao: p.data.termos_versao, aceito_em: p.data.termos_aceitos_em }] : []);
    })();
    return () => {
      vivo = false;
    };
  }, [usuario.id]);

  return (
    <Bloco titulo="Termos e privacidade aceitos">
      <p className="mt-1 text-sm text-suave">
        Versão em vigor: <span className="font-mono">{VERSAO_TERMOS}</span>. Leia a qualquer momento os{" "}
        <Link href="/termos" className="text-marca-700 underline">
          termos de uso
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" className="text-marca-700 underline">
          política de privacidade
        </Link>
        .
      </p>
      {lista === null ? (
        <p className="mt-4 text-sm text-suave">Carregando…</p>
      ) : lista === "erro" ? (
        <p className="mt-4 bg-red-50 p-3 text-sm text-red-800">Não conseguimos carregar os aceites agora.</p>
      ) : lista.length === 0 ? (
        <p className="mt-4 text-sm text-suave">Nenhum aceite registrado.</p>
      ) : (
        <ul className="mt-4 divide-y divide-borda border-y border-borda text-sm">
          {lista.map((a, i) => (
            <li key={`${a.versao}-${i}`} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5">
              <span>
                Versão <span className="font-mono">{a.versao}</span>
                {a.versao === VERSAO_TERMOS && <span className="ml-2 bg-marca-50 px-1.5 py-0.5 text-xs font-medium text-marca-800">em vigor</span>}
              </span>
              <span className="text-suave">{quando.format(new Date(a.aceito_em))}</span>
            </li>
          ))}
        </ul>
      )}
    </Bloco>
  );
}

const nada = () => () => {};

/** Chaves guardadas neste navegador, separadas por quebra de linha (texto, para comparar fácil). */
function lerChaves(): string {
  try {
    const existentes = Object.keys(localStorage);
    return CHAVES_NAVEGADOR.filter((c) => existentes.some((e) => chaveDoItem(c.chave, e)))
      .map((c) => c.chave)
      .join("\n");
  } catch {
    return "";
  }
}

function NesteNavegador() {
  const [limpo, setLimpo] = useState(false);
  // Lido direto do navegador a cada desenho (no servidor: null). Depois de limpar, o novo desenho já lê vazio.
  const lido = useSyncExternalStore(nada, lerChaves, () => null);
  const guardado = lido === null ? null : lido ? lido.split("\n") : [];

  function limpar() {
    try {
      for (const e of Object.keys(localStorage)) {
        if (CHAVES_NAVEGADOR.some((c) => chaveDoItem(c.chave, e))) localStorage.removeItem(e);
      }
    } catch {
      /* sem acesso ao armazenamento do navegador: não há o que limpar */
    }
    setLimpo(true);
  }

  return (
    <Bloco titulo="Guardado só neste navegador">
      <p className="mt-1 text-sm text-suave">
        Algumas preferências ficam só no seu aparelho, para a próxima visita ser mais rápida. Elas não vão para o nosso banco.
      </p>
      <ul className="mt-4 divide-y divide-borda border-y border-borda text-sm">
        {CHAVES_NAVEGADOR.map((c) => (
          <li key={c.chave} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5">
            <span>{c.descricao}</span>
            <span className="text-suave">{guardado === null ? "…" : guardado.includes(c.chave) ? "guardado" : "vazio"}</span>
          </li>
        ))}
        <li className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5">
          <span>O login desta conta</span>
          <span className="text-suave">até você sair</span>
        </li>
      </ul>
      <button type="button" className="botao-secundario mt-4" onClick={limpar} disabled={guardado !== null && guardado.length === 0}>
        Limpar este navegador
      </button>
      {limpo && (
        <p className="mt-3 text-sm text-marca-700" role="status">
          Pronto. Para apagar também o login, use &quot;Sair&quot;.
        </p>
      )}
    </Bloco>
  );
}
