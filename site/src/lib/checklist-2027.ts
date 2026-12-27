/**
 * Checklist "o que fazer até dezembro de 2026 e no 1º semestre de 2027", por regime
 * (item 5 do relatório de vídeos, 17/12/2026). Só texto: nenhum número calculado.
 * Fontes de cada perfil no guia /artigos/checklist-reforma-2027-por-regime (dados/conteudo.ts).
 */
export type PerfilChecklist = { id: string; titulo: string; tarefas: { quando: string; texto: string }[] };

export const CHECKLIST_2027: PerfilChecklist[] = [
  {
    id: "todos",
    titulo: "Toda empresa que emite nota",
    tarefas: [
      { quando: "até 31/12/2026", texto: "Revisar o cadastro de produtos e serviços: NCM ou NBS, CST e cClassTrib de cada item. Um código errado se repete em todas as notas." },
      { quando: "até 31/12/2026", texto: "Confirmar com o fornecedor do emissor de notas que os campos de CBS e IBS estão prontos." },
      { quando: "1º semestre de 2027", texto: "Revisar contratos com cláusula de \"tributos inclusos\" ou de reajuste, porque a CBS é cobrada por fora do preço." },
      { quando: "a partir de 01/03/2027", texto: "Vende a prazo? Juros e multa cobrados do cliente passam a ter CBS e IBS, com nota de débito ligada à nota da venda." },
    ],
  },
  {
    id: "presumido",
    titulo: "Lucro presumido",
    tarefas: [
      { quando: "em 31/12/2026", texto: "Contar o estoque de revenda e produção e guardar o custo de compra de cada item: ele vira crédito de CBS de 9,25%." },
      { quando: "até 30/06/2027", texto: "Informar o crédito do estoque na EFD-Contribuições. Ele é usado em 12 parcelas mensais, só contra a CBS." },
      { quando: "até 31/12/2026", texto: "Refazer o preço do que é vendido para pessoa física, principalmente serviços: o PIS/Cofins de 3,65% sem crédito dá lugar à CBS com crédito." },
    ],
  },
  {
    id: "real",
    titulo: "Lucro real",
    tarefas: [
      { quando: "até 31/12/2026", texto: "Registrar na escrituração todos os créditos de PIS e Cofins a que a empresa tem direito: o saldo de 2026 continua valendo nas condições da lei." },
      { quando: "1º semestre de 2027", texto: "Mapear as despesas que passam a dar crédito de CBS (energia, frete, aluguel, serviços, material de escritório) e pedir nota de todas." },
    ],
  },
  {
    id: "simples",
    titulo: "Simples Nacional",
    tarefas: [
      { quando: "dezembro de 2026", texto: "Incluir na apuração de dezembro o que foi vendido até 31/12/2026 e ainda não foi recebido: o regime de caixa acaba." },
      { quando: "março de 2027", texto: "Vende muito para empresas? Avaliar com o contador recolher CBS e IBS por fora do DAS no 2º semestre, para passar crédito cheio ao cliente." },
    ],
  },
  {
    id: "mei",
    titulo: "MEI",
    tarefas: [
      { quando: "até abril de 2027", texto: "Pagar em dia todas as guias do DAS para não perder o perdão das dívidas antigas do INSS." },
      { quando: "a partir de 01/01/2027", texto: "Venda para pessoa física: a declaração anual (DASN-Simei) pode valer como documento fiscal. Para cliente com CNPJ, a nota continua obrigatória." },
      { quando: "2027", texto: "Acompanhar o novo teto de R$ 110 mil por ano, que depende do Orçamento de 2027, e o limite de 2 empregados." },
    ],
  },
  {
    id: "pessoa-fisica",
    titulo: "Autônomo pessoa física (sem CNPJ)",
    tarefas: [
      { quando: "agora", texto: "Separar a conta pessoal da conta do trabalho e somar só o que recebe pela atividade, não o extrato inteiro." },
      { quando: "agora", texto: "Fazer o teste \"Preciso de CNPJ em 2027?\" e, se passar do limite, conversar com um contador sobre MEI ou Simples." },
    ],
  },
];
