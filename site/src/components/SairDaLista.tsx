"use client";

/**
 * T49 · Saída da lista de espera, sem conta, de dois jeitos:
 * 1. Link do aviso: /lista-espera/sair#t=<token>. O token fica no fragmento (#), que o navegador
 *    não manda ao servidor (fora de log, analytics e Referer). A página apaga o fragmento da barra
 *    de endereço e só manda o POST depois do clique em "Confirmar saída": a pré-visualização do
 *    link pelo programa de e-mail não tira ninguém da lista.
 * 2. Antes do aviso (sem link): e-mail + CAPTCHA. A resposta não diz se o e-mail estava na lista.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useCaptcha } from "@/components/Captcha";

type Estado = { tipo: "pronto" } | { tipo: "enviando" } | { tipo: "fim"; ok: boolean; mensagem: string } | { tipo: "erro"; mensagem: string; campo?: "email" };

const EMAIL_PARECE_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

async function postar(corpo: unknown): Promise<{ ok: boolean; status: number; mensagem: string; campo?: string }> {
  try {
    const r = await fetch("/api/lista-espera/sair", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const json = (await r.json().catch(() => null)) as { ok?: boolean; mensagem?: string; campo?: string } | null;
    return {
      ok: Boolean(r.ok && json?.ok),
      status: r.status,
      mensagem: typeof json?.mensagem === "string" ? json.mensagem : "Não deu certo agora. Tente de novo em instantes.",
      campo: json?.campo,
    };
  } catch {
    return { ok: false, status: 0, mensagem: "Sem conexão com o site. Confira a internet e tente de novo." };
  }
}

export function SairDaLista() {
  // undefined = ainda lendo o endereço; "" = sem token (formulário por e-mail)
  const [token, setToken] = useState<string | undefined>(undefined);
  const [estado, setEstado] = useState<Estado>({ tipo: "pronto" });
  const resultado = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get("t") ?? "";
    if (t) history.replaceState(null, "", window.location.pathname); // tira o token da barra e do histórico
    setToken(t); // eslint-disable-line react-hooks/set-state-in-effect -- só no navegador existe o fragmento
  }, []);

  useEffect(() => {
    if (estado.tipo === "fim") resultado.current?.focus();
  }, [estado.tipo]);

  if (estado.tipo === "fim") {
    return (
      <div ref={resultado} tabIndex={-1} className="mt-6 outline-none">
        <p role={estado.ok ? "status" : "alert"} className={`border-l-4 bg-white px-4 py-3 text-sm ${estado.ok ? "border-tinta" : "border-red-800 text-red-800"}`}>
          {estado.mensagem}
        </p>
        {!estado.ok && (
          <p className="mt-4 text-sm text-suave">
            Se preferir, peça a saída pelo{" "}
            <Link href="/contato" className="underline">
              contato
            </Link>
            , escrevendo do mesmo e-mail que está na lista.
          </p>
        )}
      </div>
    );
  }

  if (token === undefined) return <p className="mt-6 text-suave">Carregando…</p>;
  if (!token) return <SairPorEmail aoTerminar={(ok, mensagem) => setEstado({ tipo: "fim", ok, mensagem })} />;

  async function confirmar() {
    setEstado({ tipo: "enviando" });
    const r = await postar({ token });
    setEstado({ tipo: "fim", ok: r.ok, mensagem: r.mensagem });
  }

  return (
    <div className="mt-6">
      <p className="text-suave">Ao confirmar, o seu e-mail é apagado da lista na hora e você não recebe o aviso de abertura da assinatura.</p>
      <button type="button" onClick={confirmar} disabled={estado.tipo === "enviando"} aria-busy={estado.tipo === "enviando"} className="botao-primario mt-6">
        {estado.tipo === "enviando" ? "Saindo…" : "Confirmar saída"}
      </button>
    </div>
  );
}

/** Saída antes do aviso: só o e-mail e o CAPTCHA. */
function SairPorEmail({ aoTerminar }: { aoTerminar: (ok: boolean, mensagem: string) => void }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [ativo, setAtivo] = useState(false);
  const [estado, setEstado] = useState<Estado>({ tipo: "pronto" });
  const campo = useRef<HTMLInputElement>(null);
  const captcha = useCaptcha();

  if (!captcha.ligado) {
    return (
      <p className="mt-6 text-suave">
        Para sair da lista, escreva pelo <Link href="/contato" className="underline">contato</Link> do mesmo e-mail que está na lista. Apagamos na hora em que lermos.
      </p>
    );
  }

  function erro(mensagem: string, noCampo?: boolean) {
    setEstado({ tipo: "erro", mensagem, campo: noCampo ? "email" : undefined });
    if (noCampo) campo.current?.focus();
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (estado.tipo === "enviando") return;
    if (!EMAIL_PARECE_VALIDO.test(email.trim())) return erro("Confira o e-mail: ele parece incompleto.", true);
    if (!captcha.token) return erro("Espere a verificação de segurança terminar e tente de novo.");
    setEstado({ tipo: "enviando" });
    const r = await postar({ email, captcha: captcha.token });
    if (r.ok) return aoTerminar(true, r.mensagem);
    captcha.resetar();
    erro(r.mensagem, r.campo === "email");
  }

  const idEmail = `${id}-email`;
  const idErro = `${id}-erro`;
  const comErro = estado.tipo === "erro" ? estado : null;

  return (
    <form onSubmit={enviar} noValidate onFocus={() => setAtivo(true)} className="mt-6">
      <p className="text-suave">Digite o e-mail que você deixou na lista. Se ele estiver lá, apagamos na hora e você não recebe o aviso.</p>
      <label htmlFor={idEmail} className="rotulo mt-5">
        Seu e-mail
      </label>
      <input
        ref={campo}
        id={idEmail}
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        maxLength={254}
        required
        className="campo"
        placeholder="voce@empresa.com.br"
        aria-invalid={comErro?.campo === "email" || undefined}
        aria-describedby={comErro?.campo === "email" ? idErro : undefined}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {ativo && captcha.elemento}
      {comErro && (
        <p id={idErro} role="alert" className="mt-3 border-l-4 border-red-800 bg-white px-3 py-2 text-sm text-red-800">
          {comErro.mensagem}
        </p>
      )}
      <button type="submit" className="botao-primario mt-4" disabled={estado.tipo === "enviando"} aria-busy={estado.tipo === "enviando"}>
        {estado.tipo === "enviando" ? "Saindo…" : "Sair da lista"}
      </button>
    </form>
  );
}
