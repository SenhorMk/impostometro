"use client";

/**
 * Entrar ou criar conta (T13).
 *
 * Três jeitos, todos pelo login do Supabase:
 *  - e-mail e senha (padrão; pedido do Mateus em 01/12/2026): criar conta confirma o e-mail
 *    uma vez, depois é só e-mail e senha;
 *  - link ou código de 6 números por e-mail, sem senha;
 *  - Google, só aparece se estiver ligado no Supabase.
 * Criar a conta exige aceitar os termos e a política de privacidade.
 *
 * Correção de 01/12/2026: o link pedido no celular e aberto no computador voltava sem login
 * (PKCE: só o navegador que pediu consegue trocar o link). Agora toda tela de "confira o seu
 * e-mail" aceita o código de 6 números, e os modelos de e-mail usam token_hash, que funciona
 * em qualquer aparelho (docs/login-email.md).
 *
 * Segurança: nenhuma mensagem diz se um e-mail tem conta ou não; tentativas repetidas são
 * barradas pelo limite do Supabase; a senha só vai para o Supabase (guardada embaralhada).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { VERSAO_TERMOS } from "@/lib/contas";
import { ERRO_SENHA, limparCodigo, mensagemErroLogin, problemaDaSenha, SENHA_MINIMA } from "@/lib/link-acesso";
import { useSessao } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";
import { useCaptcha } from "./Captcha";

export const CHAVE_ACEITE = "termos-aceitos";

function lembrarAceite() {
  try {
    localStorage.setItem(CHAVE_ACEITE, VERSAO_TERMOS);
  } catch {
    /* sem localStorage: a conta pede o aceite de novo na primeira entrada */
  }
}

/** Pergunta ao Supabase se o login com Google está ligado (endereço público, sem dado pessoal). */
function useGoogleLigado(): boolean {
  const [ligado, setLigado] = useState(false);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !chave) return;
    let vivo = true;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: chave }, credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => vivo && setLigado(Boolean(d?.external?.google)))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return ligado;
}

type Modo = "entrar" | "criar" | "link" | "esqueci";
/** Depois de mandar um e-mail: para quê ele serve (muda o texto e o tipo do código). */
type Enviado = { email: string; motivo: "link" | "confirmar" | "senha" };

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

/** Destino depois de entrar: só caminho do próprio site (T67: a tela de autorizar um assistente). */
const destinoSeguro = (d?: string) => (d && d.startsWith("/") && !d.startsWith("//") && !d.includes("\\") ? d : "/conta");

export function Entrar({ destino: pedido }: { destino?: string } = {}) {
  const destino = destinoSeguro(pedido);
  const sessao = useSessao();
  const router = useRouter();
  const googleLigado = useGoogleLigado();
  const [modo, setModo] = useState<Modo>("entrar");
  const [aceito, setAceito] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [enviado, setEnviado] = useState<Enviado | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const captcha = useCaptcha();

  if (!sessao.configurado) {
    return (
      <div className="rounded-3xl border border-borda p-7 text-center">
        <p className="text-sm font-medium text-marca-700">Contas de assinante</p>
        <h1 className="mt-2 text-2xl font-bold">As contas abrem em janeiro de 2027</h1>
        <p className="mt-3 text-sm leading-relaxed text-suave">
          Com a conta você vai poder enviar o XML das notas do mês e ver a CBS e o IBS de todas as vendas, com histórico.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-suave">Enquanto isso, a simulação continua grátis e sem cadastro.</p>
        <Link href="/#calculadora" className="botao-primario mt-6 w-full">
          Fazer uma simulação grátis
        </Link>
      </div>
    );
  }

  if (sessao.usuario) {
    return (
      <div className="rounded-3xl border border-borda p-7 text-center">
        <h1 className="text-2xl font-bold">Você já entrou</h1>
        <p className="mt-2 text-sm text-suave">{sessao.usuario.email}</p>
        <Link href={destino} className="botao-primario mt-6 w-full">
          {destino === "/conta" ? "Ir para a minha conta" : "Continuar"}
        </Link>
      </div>
    );
  }

  const sb = supabase()!;
  const origem = () => window.location.origin;

  function trocarModo(m: Modo) {
    setModo(m);
    setErro(null);
    setSenha("");
    setSenha2("");
  }

  function conferirEmail(): string | null {
    if (emailValido(email)) return email.trim();
    setErro("Confira o e-mail.");
    document.getElementById("email")?.focus();
    return null;
  }

  async function entrarComSenha(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const em = conferirEmail();
    if (!em) return;
    if (!senha) return setErro("Digite a senha.");
    setOcupado(true);
    const { error } = await sb.auth.signInWithPassword({ email: em, password: senha, options: { captchaToken: captcha.token } });
    captcha.resetar(); // cada token do CAPTCHA vale uma tentativa
    setOcupado(false);
    if (error) return setErro(mensagemErroLogin(error));
    router.push(destino);
  }

  async function criarConta(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const em = conferirEmail();
    if (!em) return;
    const problema = problemaDaSenha(senha, em);
    if (problema) return setErro(problema);
    if (senha !== senha2) return setErro("As duas senhas não são iguais.");
    setOcupado(true);
    lembrarAceite();
    const { data, error } = await sb.auth.signUp({
      email: em,
      password: senha,
      options: { emailRedirectTo: `${origem()}${destino}`, data: { termos_versao: VERSAO_TERMOS }, captchaToken: captcha.token },
    });
    captcha.resetar();
    setOcupado(false);
    if (error) return setErro(mensagemErroLogin(error));
    // Com "Confirm email" desligado no Supabase, já vem a sessão. Ligado (o recomendado), pede a confirmação.
    // Se o e-mail já tinha conta, o Supabase responde igual e não manda nada novo: não revelamos.
    if (data.session) router.push(destino);
    else setEnviado({ email: em, motivo: "confirmar" });
  }

  async function pedirLink(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const em = conferirEmail();
    if (!em) return;
    setOcupado(true);
    lembrarAceite();
    const { error } = await sb.auth.signInWithOtp({
      email: em,
      options: { emailRedirectTo: `${origem()}${destino}`, data: { termos_versao: VERSAO_TERMOS }, captchaToken: captcha.token },
    });
    captcha.resetar();
    setOcupado(false);
    if (error) return setErro(error.status === 429 ? mensagemErroLogin(error) : "Não conseguimos enviar o e-mail. Tente de novo.");
    setEnviado({ email: em, motivo: "link" });
  }

  async function esqueci(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const em = conferirEmail();
    if (!em) return;
    setOcupado(true);
    const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: `${origem()}/conta/senha`, captchaToken: captcha.token });
    captcha.resetar();
    setOcupado(false);
    if (error?.status === 429) return setErro(mensagemErroLogin(error));
    // Mesmo com erro, a mensagem é a mesma: não contamos se o e-mail tem conta.
    setEnviado({ email: em, motivo: "senha" });
  }

  async function comGoogle() {
    setErro(null);
    lembrarAceite();
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${origem()}${destino}` } });
    if (error) setErro("Não conseguimos abrir o login do Google. Use e-mail e senha.");
  }

  if (enviado) return <ConfiraEmail enviado={enviado} voltar={() => (setEnviado(null), trocarModo("entrar"))} />;

  const precisaAceite = modo === "criar" || modo === "link";
  const bloqueado = ocupado || (precisaAceite && !aceito) || !captcha.pronto;
  const titulos: Record<Modo, string> = {
    entrar: "Entrar",
    criar: "Criar conta",
    link: "Entrar sem senha",
    esqueci: "Esqueci minha senha",
  };

  return (
    <div className="rounded-3xl border border-borda p-7">
      <p className="text-sm font-medium text-marca-700">Sua conta</p>

      {(modo === "entrar" || modo === "criar") && (
        <div role="tablist" aria-label="Entrar ou criar conta" className="mt-3 grid grid-cols-2 rounded-xl bg-borda/40 p-1 text-sm font-medium">
          {(["entrar", "criar"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={modo === m}
              onClick={() => trocarModo(m)}
              className={`rounded-lg px-3 py-2 ${modo === m ? "bg-white text-tinta shadow-sm" : "text-suave"}`}
            >
              {m === "entrar" ? "Já tenho conta" : "Criar conta"}
            </button>
          ))}
        </div>
      )}

      <h1 className="mt-5 text-2xl font-bold">{titulos[modo]}</h1>
      <p className="mt-2 text-sm text-suave">
        {modo === "entrar" && "Entre com o e-mail e a senha que você cadastrou."}
        {modo === "criar" && "Leva 30 segundos: e-mail, senha e uma confirmação no seu e-mail (só na primeira vez)."}
        {modo === "link" && "Receba no e-mail um link e um código de 6 números. Se for a primeira vez, a conta é criada na hora."}
        {modo === "esqueci" &&
          "Digite o e-mail da conta. Mandamos um link e um código para você criar uma senha nova. Serve também para quem criou a conta pelo link do e-mail ou pelo Google e ainda não tem senha."}
      </p>

      <form
        onSubmit={modo === "entrar" ? entrarComSenha : modo === "criar" ? criarConta : modo === "link" ? pedirLink : esqueci}
        noValidate
        className="mt-5"
      >
        <label htmlFor="email" className="rotulo">
          Seu e-mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className="campo"
          placeholder="voce@empresa.com.br"
          aria-invalid={erro === "Confira o e-mail." || undefined}
          aria-describedby={erro ? "erro-entrar" : undefined}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {(modo === "entrar" || modo === "criar") && (
          <>
            <label htmlFor="senha" className="rotulo mt-4">
              {modo === "criar" ? "Crie uma senha" : "Senha"}
            </label>
            <input
              id="senha"
              type={verSenha ? "text" : "password"}
              autoComplete={modo === "criar" ? "new-password" : "current-password"}
              className="campo"
              minLength={modo === "criar" ? SENHA_MINIMA : undefined}
              aria-describedby={modo === "criar" ? "regra-senha" : undefined}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            {modo === "criar" && (
              <>
                <p id="regra-senha" className="mt-1 text-xs text-suave">
                  Pelo menos {SENHA_MINIMA} caracteres, com letras e números.
                </p>
                <label htmlFor="senha2" className="rotulo mt-4">
                  Repita a senha
                </label>
                <input
                  id="senha2"
                  type={verSenha ? "text" : "password"}
                  autoComplete="new-password"
                  className="campo"
                  value={senha2}
                  onChange={(e) => setSenha2(e.target.value)}
                />
              </>
            )}
            <label className="mt-2 flex items-center gap-2 text-xs text-suave">
              <input type="checkbox" checked={verSenha} onChange={(e) => setVerSenha(e.target.checked)} /> Mostrar senha
            </label>
            {modo === "entrar" && (
              <p className="mt-2 text-xs text-suave">
                Criou a conta pelo link do e-mail ou pelo Google? Ela ainda não tem senha: entre pelo link ou crie uma em &quot;Esqueci minha
                senha&quot;.
              </p>
            )}
          </>
        )}

        {precisaAceite && (
          <label className="mt-4 flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={aceito} onChange={(e) => setAceito(e.target.checked)} />
            <span>
              Li e aceito os{" "}
              <Link href="/termos" className="font-medium text-marca-700 underline" target="_blank">
                termos de uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" className="font-medium text-marca-700 underline" target="_blank">
                política de privacidade
              </Link>
              .
            </span>
          </label>
        )}

        {captcha.elemento}

        <button type="submit" disabled={bloqueado} className="botao-primario mt-5 w-full">
          {ocupado
            ? "Aguarde…"
            : { entrar: "Entrar", criar: "Criar minha conta", link: "Receber link e código", esqueci: "Mandar link para nova senha" }[modo]}
        </button>
      </form>

      {precisaAceite && !aceito && <p className="mt-3 text-xs text-suave">Marque o aceite dos termos para continuar.</p>}
      {erro && (
        <p id="erro-entrar" role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {erro}
        </p>
      )}
      {modo === "entrar" && erro === ERRO_SENHA && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="botao-secundario px-3 py-2 text-sm" onClick={() => trocarModo("link")}>
            Entrar pelo link
          </button>
          <button type="button" className="botao-secundario px-3 py-2 text-sm" onClick={() => trocarModo("esqueci")}>
            Criar uma senha
          </button>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2 text-sm">
        {modo === "entrar" && (
          <button type="button" className="text-left text-marca-700 underline" onClick={() => trocarModo("esqueci")}>
            Esqueci minha senha (ou ainda não tenho uma)
          </button>
        )}
        {modo !== "link" && (
          <button type="button" className="text-left text-suave underline" onClick={() => trocarModo("link")}>
            Prefiro entrar sem senha, com um link no e-mail
          </button>
        )}
        {(modo === "link" || modo === "esqueci") && (
          <button type="button" className="text-left text-suave underline" onClick={() => trocarModo("entrar")}>
            Voltar para e-mail e senha
          </button>
        )}
      </div>

      {googleLigado && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-suave">
            <span className="h-px flex-1 bg-borda" /> ou <span className="h-px flex-1 bg-borda" />
          </div>
          <label className="mb-3 flex items-start gap-2 text-xs text-suave">
            <input type="checkbox" className="mt-0.5" checked={aceito} onChange={(e) => setAceito(e.target.checked)} />
            <span>Para entrar com o Google pela primeira vez, aceite os termos de uso e a política de privacidade.</span>
          </label>
          <button type="button" onClick={comGoogle} disabled={!aceito} className="botao-secundario w-full disabled:opacity-60">
            Entrar com o Google
          </button>
        </>
      )}
      <p className="mt-5 text-xs text-suave">
        Problemas para entrar?{" "}
        <Link href="/ajuda#senha" className="underline hover:text-tinta">
          Veja a ajuda
        </Link>
      </p>
    </div>
  );
}

/**
 * Tela depois de mandar um e-mail. O código de 6 números entra no aparelho em que a pessoa
 * está; o link também serve (em qualquer aparelho, com o modelo de e-mail novo).
 */
function ConfiraEmail({ enviado, voltar }: { enviado: Enviado; voltar: () => void }) {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [conferindo, setConferindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const captcha = useCaptcha();

  const textos = {
    link: "um link e um código de acesso. Clique no link ou digite o código aqui. Se for a primeira vez, a conta é criada nesse momento.",
    confirmar: "um link e um código para confirmar o seu e-mail (só desta vez). Depois disso, é só entrar com e-mail e senha.",
    senha: "um link e um código para criar uma senha nova, se houver uma conta com esse e-mail.",
  } as const;

  async function comCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const token = limparCodigo(codigo);
    if (!token) {
      setErro("Digite os 6 números do código que veio no e-mail.");
      document.getElementById("codigo")?.focus();
      return;
    }
    setConferindo(true);
    // "email" vale para o código de cadastro e o de entrar; "recovery" para a senha nova.
    const tipo = enviado.motivo === "senha" ? "recovery" : "email";
    const { error } = await supabase()!.auth.verifyOtp({ email: enviado.email, token, type: tipo, options: { captchaToken: captcha.token } });
    captcha.resetar();
    setConferindo(false);
    if (error) return setErro(error.status === 429 ? mensagemErroLogin(error) : "Código errado ou vencido. Use o último e-mail que chegou.");
    router.push(enviado.motivo === "senha" ? "/conta/senha" : "/conta");
  }

  return (
    <div className="rounded-3xl border border-borda p-7 text-center" role="status">
      <h1 className="text-2xl font-bold">Confira o seu e-mail</h1>
      <p className="mt-3 text-sm leading-relaxed text-suave">
        Mandamos para <strong className="text-tinta">{enviado.email}</strong> {textos[enviado.motivo]}
      </p>
      <form onSubmit={comCodigo} noValidate className="mt-5 text-left">
        <label htmlFor="codigo" className="rotulo">
          Código do e-mail
        </label>
        <input
          id="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          className="campo text-center tracking-[0.3em]"
          placeholder="000000"
          maxLength={10}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "erro-codigo" : undefined}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
        />
        {captcha.elemento}
        <button type="submit" disabled={conferindo || !captcha.pronto} className="botao-primario mt-3 w-full">
          {conferindo ? "Conferindo…" : "Continuar com o código"}
        </button>
      </form>
      {erro && (
        <p id="erro-codigo" role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {erro}
        </p>
      )}
      <p className="mt-4 text-xs text-suave">Não chegou? Olhe a caixa de spam. Pedir de novo invalida o e-mail anterior.</p>
      <button type="button" className="mt-3 text-sm text-suave underline" onClick={voltar}>
        Voltar
      </button>
    </div>
  );
}
