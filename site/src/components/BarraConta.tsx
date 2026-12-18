"use client";

/**
 * Faixa "Sua conta" (18/12/2026), logo abaixo do cabeçalho, para quem está logado e saiu da área da conta
 * (importar notas, ferramentas, guias...). Antes, para voltar ao perfil só havia "Minha conta" no canto do
 * cabeçalho e muita gente não via. A faixa traz:
 *  - "← Voltar para ..." a última seção da conta que a pessoa abriu neste navegador (ou a Visão geral);
 *  - atalhos para as seções mais usadas depois de calcular (painel, histórico, pendências, empresas).
 *
 * Não aparece dentro de /conta (lá já existe o menu da conta), nem nas telas de entrar e de autorizar assistente.
 * No servidor e enquanto o login é conferido, não mostra nada.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CHAVE_ULTIMA_SECAO, SECOES } from "@/components/conta/PainelConta";
import { useSessao } from "@/lib/sessao";

/** Atalhos da faixa, na ordem em que aparecem. Os nomes vêm de SECOES, para não ficarem diferentes do menu. */
const ATALHOS = ["/conta/painel", "/conta/historico", "/conta/pendencias", "/conta/empresa"] as const;

/** Caminhos onde a faixa não aparece. */
const FORA = ["/conta", "/entrar", "/oauth"];

function ultimaSecao(): (typeof SECOES)[number] {
  let guardada: string | null = null;
  try {
    guardada = sessionStorage.getItem(CHAVE_ULTIMA_SECAO);
  } catch {
    // navegador sem armazenamento: volta para a Visão geral
  }
  return SECOES.find((s) => s.href === guardada) ?? SECOES[0];
}

export function BarraConta() {
  const sessao = useSessao();
  const caminho = usePathname();
  const logado = sessao.configurado && !sessao.carregando && Boolean(sessao.usuario);
  if (!logado || FORA.some((f) => caminho === f || caminho.startsWith(`${f}/`))) return null;

  const volta = ultimaSecao();
  const atalhos = ATALHOS.map((href) => SECOES.find((s) => s.href === href)!).filter((s) => s.href !== volta.href);

  return (
    <nav aria-label="Sua conta" className="border-t border-borda bg-fundo">
      <div className="mx-auto flex h-10 max-w-6xl items-center gap-1 overflow-x-auto px-4 text-sm whitespace-nowrap">
        <Link href={volta.href} className="flex shrink-0 items-center gap-1.5 py-2 pr-3 font-medium text-tinta hover:underline">
          <span aria-hidden>←</span>
          <span>
            Voltar para <span className="sm:hidden">{volta.href === "/conta" ? "a conta" : volta.curto}</span>
            <span className="hidden sm:inline">{volta.href === "/conta" ? "a minha conta" : volta.nome}</span>
          </span>
        </Link>
        <span aria-hidden className="h-4 w-px shrink-0 bg-borda" />
        <ul className="flex items-center gap-1">
          {atalhos.map((s) => (
            <li key={s.href} className="shrink-0">
              <Link href={s.href} className="block px-2 py-2 text-suave hover:text-tinta hover:underline">
                <span className="sm:hidden">{s.curto}</span>
                <span className="hidden sm:inline">{s.nome}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
