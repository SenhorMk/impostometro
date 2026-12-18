"use client";

/**
 * Moldura da área da conta (01/12/2026): menu das seções, login, link do e-mail e aceite dos termos.
 *
 * Todas as páginas de /conta (menos /conta/senha, que também serve a quem esqueceu a senha e
 * ainda não entrou) ficam dentro desta moldura, no grupo de rotas app/conta/(painel)/.
 * Ela resolve uma vez o que toda seção precisa e entrega pelo contexto (useConta):
 *  - quem está logado, ou a tela de entrar (com a explicação quando o link do e-mail falhou);
 *  - o link do e-mail (token_hash) aberto em qualquer página da conta: confirma e limpa o endereço;
 *  - o aceite dos termos (T13) e da versão nova da privacidade (LGPD, T41);
 *  - o que o servidor decidiu sobre o acesso (T37).
 *
 * Fala direto com o Supabase; as regras do banco (RLS) garantem que cada conta só lê e altera as próprias linhas.
 */
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { VERSAO_TERMOS } from "@/lib/contas";
import { useAcesso, type EstadoAcesso } from "@/lib/acesso-cliente";
import { contarEvento } from "@/lib/funil";
import { gravarAceite } from "@/lib/lgpd-navegador";
import { useLinkDaUrl } from "@/lib/link-acesso-cliente";
import { useSessao } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";
import { CHAVE_ACEITE } from "@/components/Entrar";
import { TrocaEmpresa } from "./TrocaEmpresa";

/** As seções da conta, na ordem do menu. Mudou aqui, muda no celular e no computador. */
export const SECOES = [
  { href: "/conta", nome: "Visão geral", curto: "Início" },
  { href: "/conta/ferramentas", nome: "Ferramentas", curto: "Ferramentas" },
  { href: "/conta/painel", nome: "Painel do mês", curto: "Painel" },
  { href: "/conta/pendencias", nome: "Pendências e aprovações", curto: "Pendências" },
  { href: "/conta/empresa", nome: "Empresas", curto: "Empresas" },
  { href: "/conta/assinatura", nome: "Plano e cobranças", curto: "Plano" },
  { href: "/conta/historico", nome: "Histórico de cálculos", curto: "Histórico" },
  { href: "/conta/seguranca", nome: "Acesso e segurança", curto: "Segurança" },
  { href: "/conta/desenvolvedor", nome: "API e integrações", curto: "API" },
  { href: "/conta/privacidade", nome: "Privacidade e dados", curto: "Privacidade" },
] as const;

/** Onde a conta anota a última seção aberta, para a faixa "Voltar para..." fora da conta (BarraConta). Só nesta aba. */
export const CHAVE_ULTIMA_SECAO = "conta:ultima-secao";

type Perfil = "carregando" | "ok" | "falta" | "desatualizado" | "erro";

export type ContextoConta = {
  usuario: User;
  acesso: EstadoAcesso | null;
  /** "desatualizado": aceitou uma versão antiga dos termos (a conta funciona, mas pedimos a leitura) */
  perfil: "ok" | "desatualizado" | "erro";
  aceitar: () => Promise<void>;
};

const Contexto = createContext<ContextoConta | null>(null);

/** O que a moldura já resolveu. Só funciona dentro das páginas de app/conta/(painel)/. */
export function useConta(): ContextoConta {
  const c = useContext(Contexto);
  if (!c) throw new Error("useConta fora da área da conta");
  return c;
}

function aceitePendente(): boolean {
  try {
    return localStorage.getItem(CHAVE_ACEITE) === VERSAO_TERMOS;
  } catch {
    return false;
  }
}

export function PainelConta({ children }: { children: React.ReactNode }) {
  const sessao = useSessao();
  const acesso = useAcesso();
  const caminho = usePathname();
  const router = useRouter();
  const [perfil, setPerfil] = useState<{ dono: string; valor: Perfil } | null>(null);
  const menu = useRef<HTMLElement>(null);
  // Celular: a faixa do menu rola para mostrar a seção aberta (senão "Segurança" e "Privacidade" ficam escondidas).
  useEffect(() => {
    const atual = menu.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (menu.current && atual && menu.current.scrollWidth > menu.current.clientWidth) {
      menu.current.scrollLeft = atual.offsetLeft - menu.current.clientWidth / 2 + atual.clientWidth / 2;
    }
  }, [caminho, perfil]);
  // Anota a seção aberta para o "Voltar para ..." das páginas fora da conta (importar, ferramentas...).
  useEffect(() => {
    try {
      if (SECOES.some((s) => s.href === caminho)) sessionStorage.setItem(CHAVE_ULTIMA_SECAO, caminho);
    } catch {
      // sem armazenamento: o "voltar" leva à Visão geral
    }
  }, [caminho]);
  const usuario = sessao.configurado ? sessao.usuario : null;

  // O que o link do e-mail trouxe no endereço (null no servidor; lido no navegador).
  const link = useLinkDaUrl();
  const [linkFalhou, setLinkFalhou] = useState(false);
  const [linkConfirmado, setLinkConfirmado] = useState(false);
  useEffect(() => {
    if (link?.tipo !== "token_hash") return;
    // Link novo (token_hash): confirma aqui, em qualquer aparelho, e limpa o endereço.
    let vivo = true;
    (async () => {
      const { error } = (await supabase()?.auth.verifyOtp({ token_hash: link.tokenHash, type: link.tipoOtp })) ?? { error: null };
      if (!vivo) return;
      window.history.replaceState(null, "", window.location.pathname);
      setLinkFalhou(Boolean(error));
      setLinkConfirmado(true);
    })();
    return () => {
      vivo = false;
    };
  }, [link]);
  const confirmando = link?.tipo === "token_hash" && !linkConfirmado;
  // Troca de e-mail: cada endereço confirma por um link. Depois do primeiro, avisamos que falta o outro.
  const avisoEmail =
    link?.tipo === "token_hash" && link.tipoOtp === "email_change" && linkConfirmado && !linkFalhou
      ? "Confirmação recebida. Se ainda não abriu o link mandado para o outro e-mail (o atual ou o novo), abra também: a troca só vale depois dos dois."
      : null;

  useEffect(() => {
    if (!usuario) return;
    const sb = supabase()!;
    let vivo = true;
    const definir = (valor: Perfil) => vivo && setPerfil({ dono: usuario.id, valor });
    (async () => {
      const { data, error } = await sb.from("perfis").select("termos_versao").eq("usuario_id", usuario.id).maybeSingle();
      if (error) return definir("erro");
      // LGPD: a política mudou desde o último aceite. A conta continua funcionando, mas pedimos a leitura.
      if (data) return definir(data.termos_versao === VERSAO_TERMOS ? "ok" : "desatualizado");
      // Primeira entrada: grava o aceite feito na tela de entrar (no Google não dá para mandar junto).
      if (aceitePendente() || usuario.user_metadata?.termos_versao === VERSAO_TERMOS) {
        const r = await gravarAceite(sb, usuario.id);
        if (r === "ok") contarEvento("cadastro");
        return definir(r === "erro" ? "erro" : "ok");
      }
      definir("falta");
    })();
    return () => {
      vivo = false;
    };
  }, [usuario]);

  if (!sessao.configurado || (!sessao.carregando && !usuario && !confirmando)) {
    // Sem login depois do link: vencido/já usado, ou link antigo (?code=) aberto em outro aparelho
    // ou navegador (o PKCE só troca o código no navegador que pediu). Explica o que fazer.
    const erroLink = !link
      ? null
      : link.tipo === "erro" || linkFalhou
        ? "O link de acesso venceu ou já foi usado. Toque em Entrar abaixo e peça um novo: o mais recente é o que vale."
        : link.tipo === "codigo"
          ? "Este link precisa ser aberto no mesmo aparelho e navegador em que você pediu o acesso. Toque em Entrar abaixo: entre com e-mail e senha, ou peça um link novo e use o código de 6 números do e-mail."
          : null;
    return (
      <div className="mx-auto max-w-md border border-tinta bg-white p-7 text-center">
        <p className="rotulo-secao">Minha conta</p>
        <h1 className="mt-2 font-serif text-2xl font-semibold">{sessao.configurado ? "Entre para ver a sua conta" : "As contas abrem em janeiro de 2027"}</h1>
        {erroLink && <p className="mt-4 bg-amber-50 p-3 text-left text-sm text-amber-900">{erroLink}</p>}
        {avisoEmail && <p className="mt-4 bg-marca-50 p-3 text-left text-sm text-marca-900">{avisoEmail}</p>}
        <p className="mt-3 text-sm text-suave">
          Na conta ficam as suas empresas, a assinatura, o histórico de cálculos, a senha e os seus dados.
        </p>
        <Link href="/entrar" className="botao-primario mt-6 w-full">
          Entrar
        </Link>
      </div>
    );
  }

  const perfilAtual = perfil && usuario && perfil.dono === usuario.id ? perfil.valor : "carregando";
  if (sessao.carregando || !usuario || perfilAtual === "carregando") {
    return (
      <p className="mx-auto max-w-md border border-borda bg-white p-7 text-center text-suave" role="status">
        Carregando a sua conta…
      </p>
    );
  }

  async function aceitar() {
    const primeiro = perfilAtual === "falta";
    const r = await gravarAceite(supabase()!, usuario!.id);
    if (r === "ok" && primeiro) contarEvento("cadastro");
    // "sem-sql": o banco ainda não guarda a versão nova (SQL pendente); não travamos a conta por isso.
    setPerfil({ dono: usuario!.id, valor: r === "erro" ? "erro" : "ok" });
  }

  async function sair() {
    await supabase()!.auth.signOut({ scope: "local" });
    router.push("/");
  }

  if (perfilAtual === "falta") {
    // Sem o aceite, nada da conta aparece: é o contrato que permite guardar os dados (LGPD, art. 7º, V).
    return (
      <div className="mx-auto max-w-lg border border-tinta bg-white p-7">
        <p className="rotulo-secao">Falta um passo</p>
        <h1 className="mt-2 font-serif text-2xl font-semibold">Aceite os termos para usar a conta</h1>
        <p className="mt-3 text-sm text-suave">
          Conta: {usuario.email}. Para guardar a sua empresa e o histórico, precisamos do seu aceite dos{" "}
          <Link href="/termos" className="text-marca-700 underline" target="_blank">
            termos de uso
          </Link>{" "}
          e da{" "}
          <Link href="/privacidade" className="text-marca-700 underline" target="_blank">
            política de privacidade
          </Link>
          .
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" onClick={aceitar} className="botao-primario">
            Li e aceito
          </button>
          <button type="button" onClick={sair} className="text-sm text-suave underline hover:text-tinta">
            Sair
          </button>
        </div>
      </div>
    );
  }

  const ativa = (href: string) => (href === "/conta" ? caminho === "/conta" : caminho === href || caminho.startsWith(`${href}/`));
  const contexto: ContextoConta = { usuario, acesso, perfil: perfilAtual, aceitar };

  return (
    <Contexto.Provider value={contexto}>
      <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-start justify-between gap-3 border-b border-tinta pb-4 lg:block">
            <div className="min-w-0">
              <p className="rotulo-secao">Minha conta</p>
              <p className="mt-1 truncate text-sm font-medium" title={usuario.email ?? undefined}>
                {usuario.email}
              </p>
            </div>
            <button type="button" onClick={sair} className="shrink-0 text-sm text-suave underline hover:text-tinta lg:mt-3">
              Sair
            </button>
          </div>
          {/* T62: troca rápida de empresa, em todas as seções da conta. */}
          <TrocaEmpresa usuarioId={usuario.id} />
          {/* Celular: faixa que rola para o lado. Computador: lista na lateral. */}
          <nav ref={menu} aria-label="Seções da conta" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <ul className="flex gap-1 py-3 lg:flex-col lg:gap-0 lg:py-4">
              {SECOES.map((s) => (
                <li key={s.href} className="shrink-0">
                  <Link
                    href={s.href}
                    aria-current={ativa(s.href) ? "page" : undefined}
                    className={`block whitespace-nowrap border px-3 py-2 text-sm transition lg:border-0 lg:border-l-2 lg:px-4 lg:py-2.5 ${
                      ativa(s.href)
                        ? "border-tinta bg-tinta font-medium text-papel lg:border-tinta lg:bg-fundo lg:text-tinta"
                        : "border-borda text-suave hover:border-tinta hover:text-tinta lg:border-transparent"
                    }`}
                  >
                    <span className="lg:hidden">{s.curto}</span>
                    <span className="hidden lg:inline">{s.nome}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {/* T63: ajuda a um clique de qualquer seção da conta. */}
          <p className="pb-3 text-xs text-suave lg:px-4 lg:pt-2">
            Dúvidas?{" "}
            <Link href="/ajuda" className="underline hover:text-tinta">
              Central de ajuda
            </Link>
          </p>
        </aside>

        <div className="min-w-0 space-y-6 pt-2 lg:pt-0">
          {avisoEmail && (
            <p className="bg-marca-50 p-4 text-sm text-marca-900" role="status">
              {avisoEmail}
            </p>
          )}
          {perfilAtual === "erro" && (
            <p className="bg-red-50 p-4 text-sm text-red-800" role="alert">
              Não conseguimos carregar a sua conta agora. Recarregue a página.
            </p>
          )}
          {perfilAtual === "desatualizado" && (
            <section className="border border-amber-400 bg-amber-50 p-5 text-sm text-amber-950">
              <h2 className="font-serif text-lg font-semibold">Atualizamos a política de privacidade e os termos</h2>
              <p className="mt-1">
                Explicamos cada dado que guardamos, por quanto tempo e por quê. Leia a{" "}
                <Link href="/privacidade" className="underline" target="_blank">
                  política de privacidade
                </Link>{" "}
                e os{" "}
                <Link href="/termos" className="underline" target="_blank">
                  termos de uso
                </Link>
                . Se não concordar, você pode apagar a conta em{" "}
                <Link href="/conta/privacidade" className="underline">
                  Privacidade e dados
                </Link>
                .
              </p>
              <button type="button" onClick={aceitar} className="botao-primario mt-4">
                Li e aceito a versão nova
              </button>
            </section>
          )}
          {children}
        </div>
      </div>
    </Contexto.Provider>
  );
}

/** Cabeçalho padrão de cada seção da conta: rótulo pequeno, título e uma frase do que dá para fazer. */
export function TituloSecao({ rotulo, titulo, children }: { rotulo?: string; titulo: string; children?: React.ReactNode }) {
  return (
    <div>
      {rotulo && <p className="rotulo-secao">{rotulo}</p>}
      <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">{titulo}</h1>
      {children && <p className="mt-2 max-w-2xl text-sm text-suave">{children}</p>}
    </div>
  );
}

/** Um bloco da conta: borda fina, fundo branco, cantos retos (o estilo "documento" do site). */
export function Bloco({ titulo, children, id, perigo }: { titulo?: string; children: React.ReactNode; id?: string; perigo?: boolean }) {
  return (
    <section id={id} className={`border bg-white p-5 sm:p-6 ${perigo ? "border-red-300" : "border-borda"}`}>
      {titulo && <h2 className={`text-lg font-semibold ${perigo ? "text-red-800" : ""}`}>{titulo}</h2>}
      {children}
    </section>
  );
}
