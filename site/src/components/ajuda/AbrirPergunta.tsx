"use client";

import { useEffect } from "react";

/**
 * T63: quem chega por um link como /ajuda#senha vê a pergunta já aberta.
 * O Chrome abre o <details> sozinho; o Safari antigo não, por isso este empurrãozinho.
 */
export function AbrirPergunta() {
  useEffect(() => {
    function abrir() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const alvo = id ? document.getElementById(id) : null;
      if (alvo instanceof HTMLDetailsElement && !alvo.open) {
        alvo.open = true;
        alvo.scrollIntoView();
      }
    }
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, []);
  return null;
}
