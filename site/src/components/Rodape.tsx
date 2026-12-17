import Link from "next/link";
import { Logotipo } from "@/components/marca/Marca";
import { SITE } from "@/lib/config";

/** T21: aviso de "não oficial" e crédito da licença MIT em todas as páginas. */
export function Rodape() {
  return (
    <footer className="mt-auto border-t border-tinta bg-papel">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-suave md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="text-tinta">
            <Logotipo />
          </p>
          <p className="mt-4 max-w-md leading-relaxed">
            Este site <strong>não é do governo</strong> e não tem ligação com a Receita Federal. Os cálculos usam a
            calculadora de tributos publicada pela Receita Federal do Brasil como software livre (licença MIT,
            Copyright © 2026 Receita Federal do Brasil), sem alterações. Os resultados são simulações e não
            substituem a orientação do seu contador.
          </p>
          <p className="mt-3 max-w-md leading-relaxed">
            {SITE.nome} é um produto da {SITE.marca}.
          </p>
        </div>
        <div>
          <p className="font-semibold text-tinta">Site</p>
          <ul className="mt-2 space-y-1.5">
            <li><Link href="/#calculadora" className="hover:text-tinta">Calculadora</Link></li>
            <li><Link href="/ferramentas" className="hover:text-tinta">Todas as ferramentas</Link></li>
            <li><Link href="/ajuda" className="hover:text-tinta">Central de ajuda</Link></li>
            <li><Link href="/ia" className="hover:text-tinta">Usar no ChatGPT e no Claude</Link></li>
            <li><Link href="/desenvolvedores" className="hover:text-tinta">API para desenvolvedores</Link></li>
            <li><Link href="/imposto-2027" className="hover:text-tinta">Imposto 2027 por setor</Link></li>
            <li><Link href="/artigos" className="hover:text-tinta">Guias da reforma</Link></li>
            <li><Link href="/glossario" className="hover:text-tinta">Glossário</Link></li>
            <li><Link href="/#planos" className="hover:text-tinta">Planos</Link></li>
            <li><Link href="/entrar" className="hover:text-tinta">Entrar</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-tinta">Transparência</p>
          <ul className="mt-2 space-y-1.5">
            <li>
              <a
                href="https://github.com/ReceitaFederal/calculadora-rtc-regime-regular"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-tinta"
              >
                Calculadora oficial (código aberto)
              </a>
            </li>
            <li><Link href="/termos" className="hover:text-tinta">Termos de uso</Link></li>
            <li><Link href="/privacidade" className="hover:text-tinta">Privacidade</Link></li>
            <li><Link href="/contato" className="hover:text-tinta">Contato</Link></li>
            <li><Link href="/ajuda#feedback" className="hover:text-tinta">Sugerir melhoria ou apontar erro</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
