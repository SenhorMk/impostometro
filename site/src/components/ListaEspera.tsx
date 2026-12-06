"use client";

/**
 * T49 · Formulário da lista de espera (sem conta). Reutilizável: a ligação ao card de preço
 * da página inicial é do T51 (por enquanto aparece em /lista-espera). Manda para POST /api/lista-espera.
 * T54: a inscrição só vale depois do clique no link do e-mail de confirmação.
 *
 * - Só o e-mail e um aceite afirmativo (caixa nunca vem marcada), com link para a política.
 * - O CAPTCHA (Turnstile) só carrega quando a pessoa começa a preencher, para não pesar a página.
 * - Uma falha aqui nunca atrapalha a calculadora: o componente só mostra a mensagem.
 * Mudou o texto do aceite? Suba VERSAO_ACEITE_LISTA em lib/lista-espera.ts.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useCaptcha } from "@/components/Captcha";

// Cópia das constantes de lib/lista-espera.ts (aquele arquivo usa node:crypto e é só do servidor).
// lista-espera.test.ts confere que as duas continuam iguais.
export const VERSAO_ACEITE_FORMULARIO = "2026-12-05";
const EMAIL_PARECE_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

type Estado =
  | { tipo: "editando" }
  | { tipo: "enviando" }
  | { tipo: "sucesso"; mensagem: string }
  | { tipo: "erro"; mensagem: string; campo?: "email" | "aceite" };

export function ListaEspera({ origem = "site" }: { origem?: "site" | "planos" | "resultado" }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [aceito, setAceito] = useState(false);
  const [ativo, setAtivo] = useState(false);
  const [estado, setEstado] = useState<Estado>({ tipo: "editando" });
  const captcha = useCaptcha();
  const campoEmail = useRef<HTMLInputElement>(null);
  const caixaAceite = useRef<HTMLInputElement>(null);
  const aviso = useRef<HTMLDivElement>(null);

  // O formulário some no sucesso: o foco vai para a confirmação (teclado e leitor de tela não se perdem).
  useEffect(() => {
    if (estado.tipo === "sucesso") aviso.current?.focus();
  }, [estado.tipo]);

  if (!captcha.ligado) {
    // Sem a chave pública do Turnstile o servidor recusaria tudo: melhor dizer logo.
    return <p className="text-sm text-suave">A lista de espera abre em breve. Enquanto isso, a calculadora grátis está liberada.</p>;
  }

  function erro(mensagem: string, campo?: "email" | "aceite") {
    setEstado({ tipo: "erro", mensagem, campo });
    if (campo === "email") campoEmail.current?.focus();
    if (campo === "aceite") caixaAceite.current?.focus();
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (estado.tipo === "enviando") return;
    if (!EMAIL_PARECE_VALIDO.test(email.trim())) return erro("Confira o e-mail: ele parece incompleto.", "email");
    if (!aceito) return erro("Marque a caixa dizendo que quer receber o aviso.", "aceite");
    if (!captcha.token) return erro("Espere a verificação de segurança terminar e tente de novo.");

    setEstado({ tipo: "enviando" });
    try {
      const r = await fetch("/api/lista-espera", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, aceite: true, versao: VERSAO_ACEITE_FORMULARIO, captcha: captcha.token, origem }),
      });
      const json = (await r.json().catch(() => null)) as { ok?: boolean; mensagem?: string; campo?: string } | null;
      const mensagem = typeof json?.mensagem === "string" ? json.mensagem : "Não deu certo agora. Tente de novo em instantes.";
      if (r.ok && json?.ok) {
        setEstado({ tipo: "sucesso", mensagem });
        return;
      }
      captcha.resetar(); // cada token vale uma tentativa
      erro(mensagem, json?.campo === "email" || json?.campo === "aceite" ? json.campo : undefined);
    } catch {
      captcha.resetar();
      erro("Sem conexão com o site. Confira a internet e tente de novo.");
    }
  }

  if (estado.tipo === "sucesso") {
    return (
      <div ref={aviso} tabIndex={-1} role="status" className="border-l-4 border-tinta bg-white px-4 py-3 text-sm outline-none">
        <p className="font-semibold">Confira o seu e-mail</p>
        <p className="mt-1">{estado.mensagem}</p>
        <p className="mt-2 text-suave">
          Mudou de ideia?{" "}
          <Link href="/lista-espera/sair" className="underline underline-offset-2">
            Sair da lista
          </Link>
        </p>
      </div>
    );
  }

  const idEmail = `${id}-email`;
  const idErro = `${id}-erro`;
  const comErro = estado.tipo === "erro" ? estado : null;

  return (
    <form onSubmit={enviar} noValidate onFocus={() => setAtivo(true)}>
      <label htmlFor={idEmail} className="rotulo">
        Seu e-mail
      </label>
      <input
        ref={campoEmail}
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
      <label className="mt-3 flex items-start gap-2.5 text-sm leading-snug">
        <input
          ref={caixaAceite}
          type="checkbox"
          className="mt-0.5 size-4 shrink-0"
          checked={aceito}
          aria-invalid={comErro?.campo === "aceite" || undefined}
          aria-describedby={comErro?.campo === "aceite" ? idErro : undefined}
          onChange={(e) => setAceito(e.target.checked)}
        />
        <span>
          Quero receber um único e-mail avisando quando a assinatura abrir (antes, chega um e-mail para eu confirmar o
          endereço). O e-mail fica guardado por até 6 meses e posso sair da lista quando quiser.
        </span>
      </label>
      {/* Fora do rótulo: link dentro de <label> é elemento interativo aninhado. */}
      <p className="mt-1 pl-6.5 text-sm">
        <Link href="/privacidade#lista-espera" className="underline underline-offset-2">
          Como usamos este e-mail
        </Link>
      </p>

      {ativo && captcha.elemento}

      {comErro && (
        <p id={idErro} role="alert" className="mt-3 border-l-4 border-red-800 bg-white px-3 py-2 text-sm text-red-800">
          {comErro.mensagem}
        </p>
      )}

      <button
        type="submit"
        className="botao-primario mt-4 w-full sm:w-auto"
        disabled={estado.tipo === "enviando"}
        aria-busy={estado.tipo === "enviando"}
      >
        {estado.tipo === "enviando" ? "Enviando…" : "Quero ser avisado"}
      </button>
    </form>
  );
}
