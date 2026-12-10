"use client";

/**
 * Assistentes de IA conectados à conta (T67), em Minha conta > Acesso e segurança.
 *
 * - Lista os assistentes que a pessoa autorizou (Claude, ChatGPT...) e deixa desconectar cada um
 *   (o Supabase apaga o acesso e o assistente precisa pedir autorização de novo).
 * - Permissões: quais ferramentas, quais empresas e se pode guardar no histórico. Salvas pela
 *   rota /api/conta/assistentes (só a própria pessoa, nunca um assistente).
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { OAuthGrant } from "@supabase/supabase-js";
import { FERRAMENTAS_PRIVADAS, lerPermissoes, NOMES_FERRAMENTAS, type Permissoes } from "@/lib/agentes-permissoes";
import { ENDERECO_MCP_CONTA } from "@/lib/config";
import { useEmpresas } from "@/lib/empresas-navegador";
import { cabecalhoLogin } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";
import { CopiarEndereco } from "../CopiarEndereco";
import { Bloco, useConta } from "./PainelConta";

const dia = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

export function AssistentesIA() {
  const { usuario } = useConta();
  const { empresas } = useEmpresas(usuario.id);
  const [conexoes, setConexoes] = useState<OAuthGrant[] | null | "desligado">(null);
  const [permissoes, setPermissoes] = useState<Permissoes>(() => lerPermissoes(usuario.app_metadata));
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const carregar = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [{ data: lista, error }, { data: eu }] = await Promise.all([sb.auth.oauth.listGrants(), sb.auth.getUser()]);
    setConexoes(error ? "desligado" : (lista ?? []));
    if (eu.user) setPermissoes(lerPermissoes(eu.user.app_metadata));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega do Supabase ao abrir
    void carregar();
  }, [carregar]);

  async function desconectar(g: OAuthGrant) {
    if (!window.confirm(`Desconectar ${g.client.name || "este assistente"}? Ele perde o acesso à conta na hora.`)) return;
    const { error } = await supabase()!.auth.oauth.revokeGrant({ clientId: g.client.id });
    setAviso(error ? { ok: false, texto: "Não deu para desconectar agora. Tente de novo." } : { ok: true, texto: `${g.client.name || "Assistente"} desconectado.` });
    void carregar();
  }

  async function salvar(novas: Permissoes) {
    setPermissoes(novas);
    setSalvando(true);
    setAviso(null);
    try {
      const r = await fetch("/api/conta/assistentes", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(await cabecalhoLogin()) },
        body: JSON.stringify({ ferramentas: novas.ferramentas, guardar: novas.guardar, empresas: novas.empresas }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.erro ?? "Não deu para salvar.");
      setPermissoes(lerPermissoes({ assistentes_ia: d.permissoes }));
      setAviso({ ok: true, texto: "Permissões salvas. Valem no próximo pedido do assistente." });
    } catch (e) {
      setAviso({ ok: false, texto: e instanceof Error ? e.message : "Não deu para salvar." });
      void carregar();
    } finally {
      setSalvando(false);
    }
  }

  const empresasLiberadas = permissoes.empresas === "todas" ? empresas.map((e) => e.id) : permissoes.empresas;
  function alternarEmpresa(id: string) {
    const lista = empresasLiberadas.includes(id) ? empresasLiberadas.filter((x) => x !== id) : [...empresasLiberadas, id];
    void salvar({ ...permissoes, empresas: lista.length === empresas.length ? "todas" : lista });
  }

  return (
    <Bloco titulo="Assistentes de IA" id="assistentes">
      <p className="mt-2 text-sm text-suave">
        Conecte o Claude, o ChatGPT ou outro assistente à sua conta para perguntar sobre as suas notas (&quot;quanto deu de CBS e IBS em março?&quot;,
        &quot;tem alguma nota com problema?&quot;). O assistente só vê o que você liberar aqui e nunca muda nem apaga nada na conta.{" "}
        <Link href="/ia#conta" className="underline">
          Como conectar
        </Link>
      </p>
      <div className="mt-4">
        <CopiarEndereco endereco={ENDERECO_MCP_CONTA} rotulo="Endereço do conector com login" />
      </div>

      <h3 className="mt-6 text-sm font-semibold">Conectados</h3>
      {conexoes === null && <p className="mt-1 text-sm text-suave">Carregando…</p>}
      {conexoes === "desligado" && <p className="mt-1 text-sm text-suave">O login de assistentes ainda está sendo ligado. Volte em breve.</p>}
      {Array.isArray(conexoes) && conexoes.length === 0 && <p className="mt-1 text-sm text-suave">Nenhum assistente conectado.</p>}
      {Array.isArray(conexoes) && conexoes.length > 0 && (
        <ul className="mt-2 divide-y divide-borda border border-borda">
          {conexoes.map((g) => (
            <li key={g.client.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <div>
                <p className="font-medium">{g.client.name || "Assistente sem nome"}</p>
                <p className="text-suave">
                  Autorizado em {dia.format(new Date(g.granted_at))}
                  {g.client.uri ? ` · ${new URL(g.client.uri).hostname}` : ""}
                </p>
              </div>
              <button type="button" className="botao-secundario" onClick={() => desconectar(g)}>
                Desconectar
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-6 text-sm font-semibold">O que os assistentes podem fazer</h3>
      <ul className="mt-2 space-y-2">
        {FERRAMENTAS_PRIVADAS.map((nome) => (
          <li key={nome}>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={permissoes.ferramentas[nome]}
                disabled={salvando}
                onChange={(e) => salvar({ ...permissoes, ferramentas: { ...permissoes.ferramentas, [nome]: e.target.checked } })}
              />
              <span>
                <span className="font-medium">{NOMES_FERRAMENTAS[nome].titulo}</span>
                <span className="block text-suave">{NOMES_FERRAMENTAS[nome].explicacao}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <label className="mt-4 flex items-start gap-3 border border-amber-300 bg-amber-50 p-3 text-sm">
        <input type="checkbox" className="mt-1" checked={permissoes.guardar} disabled={salvando} onChange={(e) => salvar({ ...permissoes, guardar: e.target.checked })} />
        <span>
          <span className="font-medium">Pode guardar no histórico o XML que eu mandar na conversa</span>
          <span className="block text-amber-900">
            Desligado, o assistente só calcula e mostra. Ligado, ele guarda quando você pedir (o assistente pergunta antes), marcado como
            &quot;Assistente de IA&quot;. Nada é apagado ou alterado.
          </span>
        </span>
      </label>

      {empresas.length > 1 && (
        <>
          <h3 className="mt-6 text-sm font-semibold">Empresas que os assistentes enxergam</h3>
          <ul className="mt-2 space-y-1">
            {empresas.map((e) => (
              <li key={e.id}>
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" checked={empresasLiberadas.includes(e.id)} disabled={salvando} onChange={() => alternarEmpresa(e.id)} />
                  {e.apelido}
                </label>
              </li>
            ))}
          </ul>
          {permissoes.empresas !== "todas" && <p className="mt-1 text-xs text-suave">Cálculos sem empresa ficam escondidos enquanto só algumas empresas estiverem liberadas.</p>}
        </>
      )}

      {aviso && (
        <p className={`mt-4 text-sm ${aviso.ok ? "text-marca-700" : "text-red-700"}`} role="status">
          {aviso.texto}
        </p>
      )}
      <p className="mt-4 text-xs text-suave">
        Cada uso aparece em &quot;Atividade da conta&quot;, logo abaixo. O assistente recebe as respostas e as guarda conforme a política dele (Anthropic, OpenAI...).
      </p>
    </Bloco>
  );
}
