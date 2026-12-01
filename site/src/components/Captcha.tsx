"use client";

/**
 * CAPTCHA do login (Cloudflare Turnstile, grátis), 01/12/2026.
 *
 * Com a "Captcha protection" ligada no Supabase (Authentication › Attack Protection), o Supabase
 * só aceita entrar, criar conta, pedir link/código e "esqueci a senha" com um token do Turnstile.
 * Este componente mostra o desafio (quase sempre invisível: o Turnstile confere sozinho) e
 * entrega o token. Cada token vale UMA tentativa: depois de usar, chame resetar().
 *
 * Variável na Vercel: TURNSTILE_SITE_KEY (a chave PÚBLICA do site, começa com 0x4). A chave
 * secreta fica só no Supabase. Sem a variável, o CAPTCHA some e o login funciona como antes
 * (desde que o CAPTCHA também esteja desligado no Supabase). Passo a passo em docs/seguranca.md.
 */
import { useCallback, useEffect, useRef, useState } from "react";

export const CHAVE_SITE_TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type Turnstile = {
  render: (el: HTMLElement, opcoes: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let carregando: Promise<Turnstile> | null = null;
function carregarTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (carregando) return carregando;
  carregando = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    s.onerror = () => {
      carregando = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(s);
  });
  return carregando;
}

function Widget({ aoReceber, aoFalhar }: { aoReceber: (t: string | null) => void; aoFalhar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | null = null;
    let vivo = true;
    carregarTurnstile()
      .then((t) => {
        if (!vivo || !caixa.current) return;
        id = t.render(caixa.current, {
          sitekey: CHAVE_SITE_TURNSTILE,
          language: "pt-br",
          appearance: "interaction-only",
          callback: (token: string) => aoReceber(token),
          "expired-callback": () => aoReceber(null),
          "error-callback": () => aoFalhar(),
        });
      })
      .catch(() => vivo && aoFalhar());
    return () => {
      vivo = false;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [aoReceber, aoFalhar]);
  return <div ref={caixa} className="mt-4 flex justify-center empty:mt-0" />;
}

/**
 * `elemento`: ponha dentro do formulário. `token`: mande em options.captchaToken.
 * `pronto`: false enquanto o token não chegou (deixe o botão desligado).
 */
export function useCaptcha() {
  const ligado = Boolean(CHAVE_SITE_TURNSTILE);
  const [token, setToken] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [rodada, setRodada] = useState(0);
  const aoReceber = useCallback((t: string | null) => {
    setToken(t);
    if (t) setFalhou(false);
  }, []);
  const aoFalhar = useCallback(() => setFalhou(true), []);
  const resetar = useCallback(() => {
    setToken(null);
    setRodada((n) => n + 1);
  }, []);
  return {
    ligado,
    token: token ?? undefined,
    pronto: !ligado || Boolean(token),
    resetar,
    elemento: ligado ? (
      <>
        <Widget key={rodada} aoReceber={aoReceber} aoFalhar={aoFalhar} />
        {falhou && (
          <p role="alert" className="mt-2 text-center text-xs text-red-800">
            A verificação de segurança não carregou. Recarregue a página ou desligue bloqueadores de anúncio para este site.
          </p>
        )}
        {!token && !falhou && <p className="mt-2 text-center text-xs text-suave">Conferindo que você não é um robô…</p>}
      </>
    ) : null,
  };
}
