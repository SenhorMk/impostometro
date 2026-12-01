"use client";

/**
 * A conta logada já tem senha? (01/12/2026) Pergunta ao banco pela função minha_conta_tem_senha
 * (supabase/migrations/20261201230000_minha_conta_tem_senha.sql), que só responde sim ou não sobre a própria conta.
 * null = carregando ou o banco ainda não tem a função (aí a tela mostra o texto genérico).
 */
import { useEffect, useState } from "react";
import { supabase } from "./supabase-navegador";

export function useTemSenha(usuarioId: string): boolean | null {
  const [estado, setEstado] = useState<{ dono: string; valor: boolean | null } | null>(null);
  useEffect(() => {
    let vivo = true;
    supabase()
      ?.rpc("minha_conta_tem_senha")
      .then(({ data, error }) => vivo && setEstado({ dono: usuarioId, valor: error || typeof data !== "boolean" ? null : data }));
    return () => {
      vivo = false;
    };
  }, [usuarioId]);
  return estado?.dono === usuarioId ? estado.valor : null;
}
