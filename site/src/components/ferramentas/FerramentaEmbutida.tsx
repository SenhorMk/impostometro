/**
 * Mostra uma ferramenta que também mora dentro de um guia (T77). Um lugar só para o guia
 * (/artigos/[slug]) e para a página própria (/ferramentas/[slug]) escolherem o componente.
 */
import { CalculadoraEstoque } from "@/components/CalculadoraEstoque";
import { ChecklistRegime } from "@/components/ChecklistRegime";
import { Comparar2026x2027 } from "@/components/Comparar2026x2027";
import { ExemploFornecedor } from "@/components/ExemploFornecedor";
import { ExemploHospedagem } from "@/components/ExemploHospedagem";
import { TesteCnpj } from "@/components/TesteCnpj";
import type { IdEmbutida } from "@/dados/ferramentas";

export function FerramentaEmbutida({ id }: { id: IdEmbutida }) {
  switch (id) {
    case "teste-cnpj":
      return <TesteCnpj />;
    case "exemplo-hospedagem":
      return <ExemploHospedagem />;
    case "exemplo-fornecedor":
      return <ExemploFornecedor />;
    case "credito-estoque":
      return <CalculadoraEstoque />;
    case "comparar-2026-2027":
      return <Comparar2026x2027 />;
    case "checklist-regime":
      return <ChecklistRegime />;
  }
}
