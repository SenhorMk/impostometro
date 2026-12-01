"use client";

/**
 * Criar ou trocar a senha (01/12/2026, pedido do Mateus).
 *
 * Chega aqui de três jeitos: pelo link de "esqueci minha senha" (token_hash do modelo de
 * e-mail, ou ?code= no mesmo navegador), pelo código de 6 números da tela de entrar, ou de
 * dentro da conta ("Criar ou trocar a senha"). Nos três casos a pessoa já está logada quando
 * o formulário aparece; a senha nova vai só para o Supabase, que guarda embaralhada.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLinkDaUrl } from "@/lib/link-acesso-cliente";
import { mensagemErroLogin, problemaDaSenha, SENHA_MINIMA } from "@/lib/link-acesso";
import { useSessao } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";

export function NovaSenha() {
  const sessao = useSessao();
  const router = useRouter();
  const link = useLinkDaUrl();
  const [linkConfirmado, setLinkConfirmado] = useState(false);
  const [linkFalhou, setLinkFalhou] = useState(false);
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [ver, setVer] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (link?.tipo !== "token_hash") return;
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
  if (!sessao.configurado) return null;
  if (sessao.carregando || confirmando) return <p className="rounded-3xl border border-borda p-7 text-center text-suave">Carregando…</p>;

  if (!sessao.usuario) {
    const motivo =
      linkFalhou || link?.tipo === "erro"
        ? "O link venceu ou já foi usado. Peça um novo: o mais recente é o que vale."
        : link?.tipo === "codigo"
          ? "Este link precisa ser aberto no mesmo aparelho e navegador em que você pediu. Peça um novo ou use o código de 6 números do e-mail."
          : "Para criar uma senha nova, peça um link em \"Esqueci minha senha\".";
    return (
      <div className="rounded-3xl border border-borda p-7 text-center">
        <h1 className="text-2xl font-bold">Senha</h1>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{motivo}</p>
        <Link href="/entrar" className="botao-primario mt-6 w-full">
          Ir para entrar
        </Link>
      </div>
    );
  }

  const email = sessao.usuario.email ?? "";

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const problema = problemaDaSenha(senha, email);
    if (problema) return setErro(problema);
    if (senha !== senha2) return setErro("As duas senhas não são iguais.");
    setSalvando(true);
    const { error } = await supabase()!.auth.updateUser({ password: senha });
    setSalvando(false);
    if (error) {
      if (error.code === "same_password") return setErro("A senha nova precisa ser diferente da atual.");
      if (error.code === "reauthentication_needed")
        return setErro("Por segurança, entre de novo (pelo link ou código do e-mail) e troque a senha logo em seguida.");
      return setErro(mensagemErroLogin(error)?.startsWith("Muitas") ? mensagemErroLogin(error) : "Não conseguimos salvar a senha. Tente de novo.");
    }
    setPronto(true);
  }

  if (pronto) {
    return (
      <div className="rounded-3xl border border-borda p-7 text-center" role="status">
        <h1 className="text-2xl font-bold">Senha salva</h1>
        <p className="mt-3 text-sm text-suave">Da próxima vez, entre com {email} e a senha nova.</p>
        <button type="button" className="botao-primario mt-6 w-full" onClick={() => router.push("/conta/seguranca")}>
          Ir para a minha conta
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={salvar} noValidate className="rounded-3xl border border-borda p-7">
      <Link href="/conta/seguranca" className="text-sm text-suave underline hover:text-tinta">
        ← Acesso e segurança
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Criar ou trocar a senha</h1>
      <p className="mt-2 text-sm text-suave">Conta: {email}</p>
      <label htmlFor="senha" className="rotulo mt-5">
        Senha nova
      </label>
      <input
        id="senha"
        type={ver ? "text" : "password"}
        autoComplete="new-password"
        className="campo"
        minLength={SENHA_MINIMA}
        aria-describedby="regra-senha"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
      />
      <p id="regra-senha" className="mt-1 text-xs text-suave">
        Pelo menos {SENHA_MINIMA} caracteres, com letras e números.
      </p>
      <label htmlFor="senha2" className="rotulo mt-4">
        Repita a senha nova
      </label>
      <input
        id="senha2"
        type={ver ? "text" : "password"}
        autoComplete="new-password"
        className="campo"
        value={senha2}
        onChange={(e) => setSenha2(e.target.value)}
      />
      <label className="mt-2 flex items-center gap-2 text-xs text-suave">
        <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} /> Mostrar senha
      </label>
      <button type="submit" disabled={salvando} className="botao-primario mt-5 w-full">
        {salvando ? "Salvando…" : "Salvar senha"}
      </button>
      {erro && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {erro}
        </p>
      )}
    </form>
  );
}
