/**
 * T43 · "Por que vale guardar o histórico": prazos que a lei já prevê, com o artigo de cada um.
 *
 * Só texto informativo, com a fonte. Não é cálculo e não é conselho jurídico: o que a lei obriga
 * a guardar são os documentos fiscais e a escrituração da empresa, não este histórico.
 * Fontes conferidas no texto compilado da LC 214/2025 no Planalto em 30/11/2026
 * (detalhes em docs/guarda-de-historico.md). Mudou a lei? Atualize lá e aqui.
 */
const LEI = "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm";

const PRAZOS: { titulo: string; texto: string; artigo: string }[] = [
  {
    titulo: "Crédito de CBS e IBS vale 5 anos",
    texto:
      "O crédito que a empresa apropria só pode ser usado dentro de 5 anos, contados do período seguinte ao da apropriação. Saber quando cada valor surgiu ajuda a não perder prazo.",
    artigo: "LC 214/2025, art. 54",
  },
  {
    titulo: "O governo vai propor a sua apuração",
    texto:
      "A Receita e o Comitê Gestor do IBS podem apresentar a apuração do mês já pronta. Se a empresa não se manifestar no prazo, o saldo é presumido correto. Ter os próprios números ajuda a conferir antes.",
    artigo: "LC 214/2025, art. 46, §§ 3º e 4º",
  },
  {
    titulo: "Comprovantes guardados até a decadência",
    texto:
      "Os comprovantes da escrituração que repercutem em anos futuros precisam ser conservados até acabar o prazo para o fisco cobrar aqueles anos (em regra, 5 anos pelo Código Tributário Nacional).",
    artigo: "LC 214/2025, art. 336; CTN, arts. 150, § 4º, 173 e 195",
  },
  {
    titulo: "Créditos de PIS e Cofins não somem em 2027",
    texto:
      "Os créditos de PIS e Cofins não usados até o fim dessas contribuições continuam valendo, no mesmo prazo, e podem abater a CBS, desde que estejam registrados na escrituração.",
    artigo: "LC 214/2025, art. 378",
  },
  {
    titulo: "Anos de convivência entre o sistema velho e o novo",
    texto:
      "Em 2026 há o teste (CBS 0,9% e IBS 0,1%). De 2027 a 2028, a CBS substitui PIS e Cofins e o IBS fica em 0,1%. De 2029 a 2032, ICMS e ISS diminuem a cada ano e acabam em 2033. Comparar meses de anos diferentes exige saber qual regra valia em cada um.",
    artigo: "LC 214/2025, arts. 343, 344, 346 e 347; EC 132/2023",
  },
];

export function PrazosDaReforma() {
  return (
    <details className="rounded-2xl border border-borda bg-white p-4">
      <summary className="cursor-pointer font-medium">Por que vale guardar o histórico na reforma</summary>
      <ul className="mt-3 space-y-3 text-sm">
        {PRAZOS.map((p) => (
          <li key={p.titulo}>
            <p className="font-medium">{p.titulo}</p>
            <p className="text-suave">{p.texto}</p>
            <p className="font-mono text-xs text-suave">{p.artigo}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-xl bg-fundo p-3 text-xs text-suave">
        Importante: este histórico é uma ferramenta de conferência. Ele <strong>não</strong> substitui as notas fiscais, a
        escrituração nem a guarda de documentos que a lei exige da empresa, e não é a apuração oficial. Fonte:{" "}
        <a href={LEI} className="underline" target="_blank" rel="noopener noreferrer">
          LC 214/2025 no site do Planalto
        </a>
        .
      </p>
    </details>
  );
}
