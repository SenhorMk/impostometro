/**
 * Ferramentas dentro da conta (T77): as funções da conta primeiro, depois as grátis, por grupo.
 * Mesma lista de /ferramentas (dados/ferramentas.ts).
 */
import { GradeFerramentas } from "@/components/ferramentas/Cartoes";
import { FERRAMENTAS, GRUPOS } from "@/dados/ferramentas";
import { TituloSecao } from "./PainelConta";

const ORDEM = ["conta", "calcular", "planejar", "entender"] as const;

export function FerramentasConta() {
  return (
    <div className="space-y-8">
      <TituloSecao titulo="Ferramentas">
        Tudo o que o site faz, num lugar só. As da conta usam a empresa que você cadastrou.
      </TituloSecao>
      {ORDEM.map((id) => {
        const g = GRUPOS.find((x) => x.id === id)!;
        return (
          <section key={id}>
            <h2 className="text-lg font-semibold">{g.nome}</h2>
            <p className="text-sm text-suave">{g.descricao}</p>
            <GradeFerramentas ferramentas={FERRAMENTAS.filter((f) => f.grupo === id)} naConta colunas={3} className="mt-3" />
          </section>
        );
      })}
    </div>
  );
}
