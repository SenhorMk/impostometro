"use client";

/** Lê o link do e-mail no endereço atual, sem quebrar a página feita no servidor (lá é null). */
import { useMemo, useSyncExternalStore } from "react";
import { lerLinkDaUrl, type LinkNaUrl } from "./link-acesso";

const nada = () => () => {};

export function useLinkDaUrl(): LinkNaUrl {
  const endereco = useSyncExternalStore(
    nada,
    () => window.location.search + "\u0000" + window.location.hash,
    () => "",
  );
  return useMemo(() => {
    if (!endereco) return null;
    const [busca, hash] = endereco.split("\u0000");
    return lerLinkDaUrl(busca, hash);
  }, [endereco]);
}
