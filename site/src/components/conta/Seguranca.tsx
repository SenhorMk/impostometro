"use client";

/**
 * Acesso e segurança (área da conta, 01/12/2026): e-mail da conta (com troca confirmada pelos
 * dois endereços), senha, formas de entrar e sair de todos os aparelhos.
 *
 * Tudo passa pelo Supabase Auth: o site nunca vê nem guarda a senha. A troca de e-mail usa
 * "Secure email change" (ligado no painel): o Supabase manda um link para o e-mail atual e
 * outro para o novo, e a troca só vale depois das duas confirmações. Modelo do e-mail em
 * docs/login-email.md.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mensagemErroLogin } from "@/lib/link-acesso";
import { supabase } from "@/lib/supabase-navegador";
import { useTemSenha } from "@/lib/tem-senha";
import { AssistentesIA } from "./AssistentesIA";
import { AtividadeConta } from "./AtividadeConta";
import { Bloco, TituloSecao, useConta } from "./PainelConta";

const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const dia = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

const FORMAS: Record<string, string> = {
  email: "E-mail (com senha, link ou código de 6 números)",
  google: "Conta Google",
};

/** Formato mínimo de e-mail; quem confere de verdade é o link mandado para o endereço. */
export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;

export function Seguranca() {
  const { usuario } = useConta();
  const identidades = usuario.identities ?? [];
  const temSenha = useTemSenha(usuario.id);

  return (
    <div className="space-y-6">
      <TituloSecao titulo="Acesso e segurança">
        Como você entra na conta, o e-mail usado e onde ela está aberta.
      </TituloSecao>

      <TrocarEmail />

      <Bloco titulo="Senha">
        {temSenha === false && (
          <p className="mt-2 bg-amber-50 p-3 text-sm text-amber-900">
            <strong>Você ainda não tem senha.</strong> A sua conta foi criada pelo link do e-mail ou pelo Google, então por enquanto
            você entra só por eles. Crie uma senha para poder entrar também com e-mail e senha.
          </p>
        )}
        {temSenha === true && <p className="mt-1 text-sm font-medium">Você já tem senha.</p>}
        <p className="mt-2 text-sm text-suave">
          {temSenha === null && "Entrou por link ou pelo Google? A conta ainda não tem senha: crie uma para entrar mais rápido. "}
          A senha vai direto para o sistema de login (Supabase), que guarda só uma versão embaralhada: nem nós conseguimos ler.
        </p>
        <Link href="/conta/senha" className={`${temSenha === false ? "botao-primario" : "botao-secundario"} mt-4`}>
          {temSenha === false ? "Criar minha senha" : temSenha === true ? "Trocar a senha" : "Criar ou trocar a senha"}
        </Link>
      </Bloco>

      <Bloco titulo="Formas de entrar">
        <ul className="mt-3 divide-y divide-borda border-y border-borda text-sm">
          {identidades.length === 0 ? (
            <li className="py-3">{FORMAS.email}</li>
          ) : (
            identidades.map((i) => (
              <li key={i.identity_id ?? i.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3">
                <span className="font-medium">{FORMAS[i.provider] ?? i.provider}</span>
                {i.created_at && <span className="text-suave">desde {dia.format(new Date(i.created_at))}</span>}
              </li>
            ))
          )}
        </ul>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-suave">Conta criada em</dt>
            <dd className="font-medium">{usuario.created_at ? dia.format(new Date(usuario.created_at)) : "—"}</dd>
          </div>
          <div>
            <dt className="text-suave">Último acesso</dt>
            <dd className="font-medium">{usuario.last_sign_in_at ? quando.format(new Date(usuario.last_sign_in_at)) : "—"}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-suave">
          Não reconhece o último acesso? Troque a senha e use &quot;Sair de todos os aparelhos&quot; abaixo.
        </p>
      </Bloco>

      <AssistentesIA />

      <AtividadeConta />

      <SairDeTudo />
    </div>
  );
}

function TrocarEmail() {
  const { usuario } = useConta();
  const [aberto, setAberto] = useState(false);
  const [novo, setNovo] = useState("");
  const [estado, setEstado] = useState<"pronto" | "enviando" | "enviado">("pronto");
  const [erro, setErro] = useState<string | null>(null);
  const pendente = usuario.new_email;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const email = novo.trim().toLowerCase();
    setErro(null);
    if (!emailValido(email)) return setErro("Digite um e-mail válido.");
    if (email === usuario.email?.toLowerCase()) return setErro("Esse já é o e-mail da conta.");
    setEstado("enviando");
    const { error } = await supabase()!.auth.updateUser({ email }, { emailRedirectTo: `${window.location.origin}/conta/seguranca` });
    if (error) {
      setEstado("pronto");
      // Não dizemos se o endereço já tem outra conta: a mensagem é a mesma para qualquer recusa.
      const limite = mensagemErroLogin(error);
      return setErro(limite?.startsWith("Muitas") ? limite : "Não conseguimos trocar para esse e-mail. Confira o endereço ou use outro.");
    }
    setEstado("enviado");
  }

  return (
    <Bloco titulo="E-mail da conta">
      <p className="mt-1 break-all font-mono text-sm">{usuario.email}</p>
      <p className="mt-2 text-sm text-suave">É por ele que você entra, recebe os links de acesso e recupera a senha.</p>
      {pendente && estado !== "enviado" && (
        <p className="mt-3 bg-amber-50 p-3 text-sm text-amber-900">
          Troca pendente para <strong className="break-all">{pendente}</strong>. Abra o link que mandamos para os dois e-mails para concluir.
        </p>
      )}
      {estado === "enviado" ? (
        <p className="mt-4 bg-marca-50 p-3 text-sm text-marca-900" role="status">
          Pronto. Mandamos um link para <strong className="break-all">{usuario.email}</strong> e outro para{" "}
          <strong className="break-all">{novo.trim().toLowerCase()}</strong>. A troca só vale depois que você abrir os dois (valem por 1 hora).
          Até lá, continue entrando com o e-mail atual.
        </p>
      ) : !aberto ? (
        <button type="button" className="botao-secundario mt-4" onClick={() => setAberto(true)}>
          Trocar o e-mail
        </button>
      ) : (
        <form onSubmit={enviar} noValidate className="mt-4 max-w-md space-y-3">
          <div>
            <label htmlFor="novo-email" className="rotulo">
              E-mail novo
            </label>
            <input
              id="novo-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              className="campo"
              value={novo}
              onChange={(e) => setNovo(e.target.value.slice(0, 254))}
            />
          </div>
          <p className="text-xs text-suave">Por segurança, a troca precisa ser confirmada no e-mail atual e no novo.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="botao-primario" disabled={estado === "enviando"}>
              {estado === "enviando" ? "Enviando…" : "Mandar os links de confirmação"}
            </button>
            <button type="button" className="text-sm text-suave underline hover:text-tinta" onClick={() => setAberto(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {erro && (
        <p role="alert" className="mt-3 bg-red-50 p-3 text-sm text-red-800">
          {erro}
        </p>
      )}
    </Bloco>
  );
}

function SairDeTudo() {
  const router = useRouter();
  const [confirmar, setConfirmar] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [erro, setErro] = useState(false);

  async function sair(escopo: "local" | "global") {
    setSaindo(true);
    setErro(false);
    const { error } = await supabase()!.auth.signOut({ scope: escopo });
    if (error && escopo === "global") {
      setSaindo(false);
      return setErro(true);
    }
    router.push("/");
  }

  return (
    <Bloco titulo="Onde a conta está aberta">
      <p className="mt-1 text-sm text-suave">
        Depois de entrar, o login fica guardado no aparelho para você não precisar entrar toda vez. Usou um computador emprestado ou
        perdeu o celular? Saia de todos os aparelhos de uma vez.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="botao-secundario" disabled={saindo} onClick={() => sair("local")}>
          Sair deste aparelho
        </button>
        {!confirmar && (
          <button type="button" className="botao-secundario" onClick={() => setConfirmar(true)}>
            Sair de todos os aparelhos
          </button>
        )}
      </div>
      {confirmar && (
        <div className="mt-4 bg-fundo p-4 text-sm">
          <p>
            Sair de todos os aparelhos, inclusive este? Nos outros, a conta fecha em até 1 hora (o tempo que cada acesso dura antes de ser
            renovado). Depois é só entrar de novo.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="botao-primario px-4 py-2 text-sm" disabled={saindo} onClick={() => sair("global")}>
              {saindo ? "Saindo…" : "Sim, sair de todos"}
            </button>
            <button type="button" className="px-2 py-2 text-sm text-suave underline" onClick={() => setConfirmar(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {erro && (
        <p role="alert" className="mt-3 bg-red-50 p-3 text-sm text-red-800">
          Não conseguimos encerrar os outros acessos agora. Tente de novo.
        </p>
      )}
    </Bloco>
  );
}
