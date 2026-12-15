"use client";

/**
 * Medição de visitas (custo zero): Vercel Web Analytics, plano Hobby, 50 mil eventos por mês.
 *
 * Por que esta e não Google Analytics: não usa cookie nem identifica a pessoa, então não
 * precisa de aviso de cookies (LGPD) e não deixa o site mais lento. Mostra quais páginas
 * e de onde as pessoas vêm (Instagram, Google, WhatsApp...), que é o que precisamos para
 * saber qual conteúdo orgânico funciona.
 *
 * Cuidado de privacidade: tiramos tudo depois do "?" e do "#" do endereço antes de mandar.
 * O link de login do Supabase volta com um código no endereço e ele nunca pode sair do site.
 * Só funciona depois de ligar "Analytics" no painel da Vercel (docs/lancamento-custo-zero.md).
 *
 * T73: Speed Insights mede quanto tempo cada página leva para aparecer no aparelho de quem visita
 * (LCP, INP, CLS). Também sem cookie e sem identificar ninguém, com o mesmo corte do endereço.
 * Só envia depois de ligar "Speed Insights" no painel da Vercel; antes disso, não faz nada.
 */
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

export function semParametros<E extends { url: string }>(evento: E): E {
  const url = new URL(evento.url);
  url.search = "";
  url.hash = "";
  return { ...evento, url: url.toString() };
}

export function MedicaoVisitas() {
  return (
    <>
      <Analytics beforeSend={semParametros<BeforeSendEvent>} />
      <SpeedInsights beforeSend={semParametros} />
    </>
  );
}
