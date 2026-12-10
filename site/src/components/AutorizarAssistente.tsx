"use client";

/**
 * Consentimento do conector com login (T67). Passos:
 *  1. lê o authorization_id do endereço;
 *  2. sem conta aberta, mostra o "Entrar" e volta para cá depois;
 *  3. pergunta ao Supabase quem está pedindo (nome do assistente e endereço de volta);
 *  4. a pessoa clica em Autorizar ou Recusar; o Supabase devolve o assistente ao endereço dele.
 * Se a pessoa já tinha autorizado esse assistente, o Supabase manda direto de volta.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import type { OAuthAuthorizationDetails } from "@supabase/supabase-js";
import { destinoConhecido, FERRAMENTAS_PRIVADAS, lerPermissoes, NOMES_FERRAMENTAS } from "@/lib/agentes-permissoes";
import { useSessao } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";
import { Entrar } from "./Entrar";

type Estado =
  | { etapa: "carregando" }
  | { etapa: "sem-pedido" }
  | { etapa: "erro"; texto: string }
  | { etapa: "decidir"; detalhes: OAuthAuthorizationDetails }
  | { etapa: "voltando" };

const idValido = (id: string | null) => (id && /^[\w-]{8,128}$/.test(id) ? id : null);

export function AutorizarAssistente() {
  const sessao = useSessao();
  const [id, setId] = useState<string | null | undefined>(undefined);
  const [estado, setEstado] = useState<Estado>({ etapa: "carregando" });
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o endereço só existe no navegador
    setId(idValido(new URLSearchParams(window.location.search).get("authorization_id")));
  }, []);

  const logado = sessao.configurado && !sessao.carregando && sessao.usuario !== null;

  useEffect(() => {
    if (id === undefined) return;
    if (id === null) {
      setEstado({ etapa: "sem-pedido" }); // eslint-disable-line react-hooks/set-state-in-effect -- reflete o endereço
      return;
    }
    if (!logado) return;
    let vivo = true;
    supabase()!
      .auth.oauth.getAuthorizationDetails(id)
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error || !data) return setEstado({ etapa: "erro", texto: "Este pedido de autorização venceu ou não existe. Volte ao assistente e conecte de novo." });
        if ("redirect_url" in data && !("authorization_id" in data)) {
          setEstado({ etapa: "voltando" });
          window.location.assign(data.redirect_url);
          return;
        }
        setEstado({ etapa: "decidir", detalhes: data as OAuthAuthorizationDetails });
      });
    return () => {
      vivo = false;
    };
  }, [id, logado]);

  async function decidir(aprovar: boolean) {
    if (!id) return;
    setOcupado(true);
    const oauth = supabase()!.auth.oauth;
    const { data, error } = aprovar ? await oauth.approveAuthorization(id, { skipBrowserRedirect: true }) : await oauth.denyAuthorization(id, { skipBrowserRedirect: true });
    if (error || !data?.redirect_url) {
      setOcupado(false);
      setEstado({ etapa: "erro", texto: "Não deu para registrar a sua resposta. Volte ao assistente e tente de novo." });
      return;
    }
    setEstado({ etapa: "voltando" });
    window.location.assign(data.redirect_url);
  }

  if (!sessao.configurado) return <Caixa titulo="Indisponível">O login ainda não está ligado neste site.</Caixa>;
  if (estado.etapa === "sem-pedido")
    return (
      <Caixa titulo="Nenhum pedido de autorização">
        Esta página abre sozinha quando você conecta o Calcula Reforma num assistente de IA.{" "}
        <Link href="/ia#conta" className="underline">
          Veja como conectar
        </Link>
        .
      </Caixa>
    );
  if (id && !sessao.carregando && !sessao.usuario)
    return (
      <div>
        <p className="mb-4 text-sm text-suave">Um assistente de IA pediu acesso à sua conta. Entre para decidir.</p>
        <Entrar destino={`/oauth/consent?authorization_id=${encodeURIComponent(id)}`} />
      </div>
    );
  if (estado.etapa === "erro") return <Caixa titulo="Não deu certo">{estado.texto}</Caixa>;
  if (estado.etapa === "voltando") return <Caixa titulo="Pronto">Voltando para o assistente…</Caixa>;
  if (estado.etapa !== "decidir") return <Caixa titulo="Carregando…">Conferindo o pedido.</Caixa>;

  const d = estado.detalhes;
  const permissoes = lerPermissoes(sessao.configurado && sessao.usuario ? sessao.usuario.app_metadata : null);
  const ligadas = FERRAMENTAS_PRIVADAS.filter((f) => permissoes.ferramentas[f]);
  let destino = "";
  let conhecido = false;
  try {
    const u = new URL(d.redirect_uri);
    destino = u.hostname;
    conhecido = u.protocol === "https:" && destinoConhecido(u.hostname);
  } catch {
    destino = d.redirect_uri;
  }

  return (
    <div className="border border-borda bg-white p-6 sm:p-7">
      <p className="rotulo-secao">Autorizar assistente de IA</p>
      <h1 className="mt-2 font-serif text-2xl font-semibold">
        {d.client.name || "Um assistente"} quer ler a sua conta do Calcula Reforma
      </h1>
      <p className="mt-2 text-sm text-suave">
        Conta: <strong>{d.user.email}</strong> · volta para <strong>{destino}</strong>
      </p>
      {!conhecido && (
        <p role="alert" className="mt-4 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Atenção:</strong> o endereço de volta ({destino}) não é de um assistente conhecido (Claude ou ChatGPT). Qualquer um pode dar a um
          aplicativo o nome que quiser. Só autorize se foi você mesmo quem acabou de adicionar este conector.
        </p>
      )}
      <h2 className="mt-5 text-sm font-semibold">Ele vai poder</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {ligadas.map((f) => (
          <li key={f}>{NOMES_FERRAMENTAS[f].titulo}</li>
        ))}
        {permissoes.guardar && <li>Guardar no histórico o XML que você mandar na conversa, quando você pedir</li>}
        <li>Usar a calculadora grátis (simular, comparar, consultar alíquotas e leis)</li>
      </ul>
      <h2 className="mt-4 text-sm font-semibold">Ele não vai poder</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-suave">
        <li>Apagar ou alterar notas, empresas ou dados da conta</li>
        <li>Ver a assinatura, os aceites e o registro de atividades</li>
        <li>Apagar a conta ou aceitar termos por você</li>
      </ul>
      <p className="mt-4 text-xs text-suave">
        Autorize só assistentes em que você confia: as respostas vão para a empresa do assistente. Você muda as permissões e desconecta quando quiser em
        Minha conta &gt; Acesso e segurança &gt; Assistentes de IA. Cada uso fica registrado na atividade da conta.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="botao-primario" disabled={ocupado} onClick={() => decidir(true)}>
          Autorizar
        </button>
        <button type="button" className="botao-secundario" disabled={ocupado} onClick={() => decidir(false)}>
          Recusar
        </button>
      </div>
    </div>
  );
}

function Caixa({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="border border-borda bg-white p-7 text-center">
      <h1 className="text-xl font-semibold">{titulo}</h1>
      <p className="mt-2 text-sm text-suave">{children}</p>
    </div>
  );
}
