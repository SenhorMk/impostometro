"use client";

/**
 * Checklist por regime com botão "Imprimir ou salvar em PDF" (item 5 do relatório de vídeos, 17/12/2026).
 * O texto vem de lib/checklist-2027.ts. A versão de impressão usa o mesmo #relatorio-impressao do
 * relatório do período (CSS em globals.css): portal no <body>, impressão e some depois.
 */
import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { CHECKLIST_2027 } from "@/lib/checklist-2027";
import { SITE } from "@/lib/config";

function Impressao({ aoTerminar }: { aoTerminar: () => void }) {
  useEffect(() => {
    window.addEventListener("afterprint", aoTerminar);
    const t = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("afterprint", aoTerminar);
    };
  }, [aoTerminar]);

  return createPortal(
    <div id="relatorio-impressao" className="relatorio">
      <header>
        <p className="relatorio-marca">{SITE.nomeCompleto} · checklist da reforma tributária</p>
        <h1>O que fazer até dezembro de 2026 e no 1º semestre de 2027</h1>
      </header>
      {CHECKLIST_2027.map((p) => (
        <section key={p.id}>
          <h2>{p.titulo}</h2>
          <ul>
            {p.tarefas.map((t) => (
              <li key={t.texto}>
                ☐ <strong>{t.quando}:</strong> {t.texto}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <footer>
        Material educativo, conferido na lei e em publicações oficiais em 17/12/2026. Confirme cada passo com o seu contador. {SITE.nomeCompleto} não é um site do governo.
      </footer>
    </div>,
    document.body,
  );
}

export function ChecklistRegime() {
  const id = useId();
  const [imprimindo, setImprimindo] = useState(false);
  const [feitos, setFeitos] = useState<Record<string, boolean>>({});
  const terminar = useCallback(() => setImprimindo(false), []);

  return (
    <section aria-labelledby={`${id}-titulo`} className="mt-8 rounded-2xl border border-borda bg-white p-5 sm:p-7">
      <p className="rotulo-secao">Checklist · as marcações ficam só nesta tela</p>
      <h2 id={`${id}-titulo`} className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">O que fazer, por regime</h2>
      <button type="button" className="botao-secundario mt-4" onClick={() => setImprimindo(true)}>
        Imprimir ou salvar em PDF
      </button>
      {CHECKLIST_2027.map((p) => (
        <div key={p.id} className="mt-6">
          <h3 className="text-lg font-semibold">{p.titulo}</h3>
          <ul className="mt-2 grid gap-2">
            {p.tarefas.map((t) => {
              const chave = `${p.id}:${t.texto}`;
              return (
                <li key={chave}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-md border border-tinta/15 px-3.5 py-3 text-sm leading-6">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0"
                      checked={!!feitos[chave]}
                      onChange={(e) => setFeitos((f) => ({ ...f, [chave]: e.target.checked }))}
                    />
                    <span>
                      <span className="font-medium text-tinta">{t.quando}: </span>
                      <span className={feitos[chave] ? "text-suave line-through" : "text-suave"}>{t.texto}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {imprimindo && <Impressao aoTerminar={terminar} />}
    </section>
  );
}
