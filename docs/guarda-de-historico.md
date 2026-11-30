# Guardar histórico na reforma: o que a lei exige e o que é exagero

Pesquisa feita em 30/11/2026 para o T43, depois de um vídeo dizer que "as empresas vão precisar ter o histórico das coisas". Fonte principal: texto compilado da **LC 214/2025** no site do Planalto (https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm), lido direto, artigo por artigo. Mudou a lei? Atualize esta página e `site/src/components/PrazosDaReforma.tsx`.

> Isto não é parecer jurídico nem contábil. Serve para o produto não prometer o que a lei não diz. Antes de publicar texto de marketing com artigo de lei, peça para o contador ou advogado do T21 revisar.

## 1. O que é real (está na lei)

| Regra | Artigo | O que significa para a empresa |
|---|---|---|
| Crédito de CBS/IBS vale **5 anos** | LC 214, art. 54: "O direito de utilização dos créditos extinguir-se-á após o prazo de 5 (cinco) anos, contado do primeiro dia do período subsequente ao de apuração em que tiver ocorrido a apropriação do crédito." | Quem não controla quando cada crédito surgiu pode perder crédito. |
| Crédito só com **nota eletrônica idônea** e imposto extinto (pago) | LC 214, art. 47 | O histórico de notas e pagamentos sustenta o crédito. |
| **Apuração assistida**: o governo apresenta o saldo do mês; confirmar vira confissão de dívida; **ficar calado = saldo presumido correto** | LC 214, art. 46, §§ 3º e 4º | É o argumento mais forte: a empresa precisa de números próprios para conferir a proposta do fisco dentro do prazo. |
| Comprovantes da escrituração que repercutem em anos futuros ficam guardados **até a decadência** | LC 214, art. 336 (repete a lógica do CTN, art. 195, parágrafo único) | Não é novidade da reforma, mas continua valendo para CBS/IBS. Em regra 5 anos (CTN, arts. 150, § 4º, e 173). |
| Quem usa sistema próprio guarda a **documentação técnica do sistema** para auditoria | LC 214, art. 337 | Vale para o sistema de gestão da empresa, não para um simulador. |
| Créditos de **PIS/Cofins** não usados até a extinção **continuam válidos**, no mesmo prazo, e abatem a CBS, se estiverem registrados na escrituração | LC 214, art. 378 | Na virada de 2027 a empresa precisa saber quanto tinha de crédito antigo. |
| **Transição**: 2026 teste (CBS 0,9%, IBS 0,1%), com dispensa de recolhimento para quem cumprir as obrigações acessórias; 2027–2028 CBS cheia menos 0,1 p.p. e IBS 0,05% + 0,05% | LC 214, arts. 343, 344, 346, 347 e 348, § 1º | Vários anos com regras diferentes convivendo: comparar meses exige saber qual regra valia em cada um. |
| ICMS e ISS caem 10% ao ano de 2029 a 2032 e acabam em 2033; saldo credor de ICMS de 31/12/2032 é aproveitado depois, conforme lei complementar | EC 132/2023 (ADCT, arts. 125 a 134); regulamentação na LC 227/2026 | Quem tem saldo credor de ICMS vai precisar provar a origem anos depois. **Suposição:** prazos e número de parcelas (fala-se em 240) ainda não foram conferidos no texto da LC 227; não usar no marketing antes de conferir. |
| Split payment (imposto separado na liquidação do pagamento) | LC 214, arts. 31 a 36; o simplificado é opcional (art. 33) e a implantação é gradual (art. 35) | Não exige histórico do contribuinte; muda o fluxo de caixa. Não usar como argumento de "guardar histórico". |

## 2. O que é exagero (não prometer)

- **"A lei obriga a usar um sistema de histórico."** Não. A obrigação é guardar documentos fiscais e escrituração. O histórico do site não é escrituração, não é livro fiscal e não vale como prova perante o fisco.
- **"Sem histórico você vai ser multado."** Multa vem de não emitir nota, não escriturar ou não pagar, não de não ter um simulador.
- **"Guarde por 10 anos" / prazos inventados.** O prazo geral continua o da decadência (em regra 5 anos). Não criar números.
- **"O governo vai cobrar tudo de novo."** A apuração assistida é uma proposta que a empresa pode ajustar; o risco real é **não conferir** no prazo.
- **"Seus dados ficam guardados para sempre."** Não ficam: a conta inativa é apagada (T42) e a pessoa pode apagar quando quiser.

## 3. O que o produto entrega de verdade (T43)

- Linha do tempo por **mês das vendas**, com a soma dos cálculos guardados de cada mês e avisos quando a soma pode enganar (cálculo repetido, lote com notas de mais de um mês, itens não calculados, tabelas de alíquotas diferentes).
- Cada cálculo continua com a **versão da calculadora e das alíquotas** da época; se a tabela mudou depois, aparece o selo "tabela de alíquotas 2026-11-25" (por exemplo).
- **Planilha do histórico** (CSV) para o contador: um cálculo por linha, com período, totais em centavos, versões e anotação.
- **Anotação** em cada cálculo ("enviado ao contador em 05/02").
- Quadro "Por que vale guardar o histórico na reforma", com os artigos acima.

Fica para depois (sem inventar número): comparação do **mesmo** mês em anos diferentes com o porte recalculando cada ano; depende do T36 (cenários) e de o porte aceitar as alíquotas de cada ano da transição.

## 4. Textos de marketing honestos

Use estes ou variações. Sempre com o "porquê" verdadeiro e sem dizer que a lei obriga a usar o site.

**Landing (seção de assinatura)**

- Título: "Seu histórico da reforma, mês a mês"
- Texto: "De 2026 a 2033 as regras mudam todo ano. Guarde cada cálculo com a versão da calculadora oficial e das alíquotas usadas e compare os meses mesmo depois que o Senado ou a Receita mudarem algo."
- Bullet: "Confira a apuração que o governo vai propor. Pela LC 214/2025 (art. 46), se a empresa não se manifestar no prazo, o saldo proposto vale. Tenha seus próprios números para comparar."
- Bullet: "Crédito de CBS e IBS vence em 5 anos (art. 54). Saiba de que mês veio cada valor."
- Bullet: "Planilha do histórico para o seu contador, com os mesmos centavos da tela."
- Rodapé da seção: "O histórico é uma ferramenta de conferência. Não substitui as notas fiscais, a escrituração nem o seu contador."

**SEO (artigo novo sugerido para o T30)**

- Título: "Preciso guardar histórico na reforma tributária? O que a LC 214 diz"
- Descrição: "O que muda na guarda de documentos com a CBS e o IBS: prazo de 5 anos dos créditos, apuração assistida, créditos de PIS/Cofins e a transição até 2033. Com os artigos da lei."
- Buscas que ele responde: "reforma tributária guardar documentos", "prazo crédito IBS CBS", "apuração assistida o que é", "crédito PIS Cofins 2027".

**Redes sociais (tom do vídeo, sem exagero)**

- "A reforma não manda você comprar sistema. Mas manda conferir: se o governo propuser a sua apuração e você ficar quieto, vale o número dele (LC 214, art. 46). Ter o histórico dos seus cálculos é o jeito mais simples de conferir."
- "Crédito de CBS e IBS tem validade: 5 anos (LC 214, art. 54). Quem não anota de onde veio, perde."

**Evite:** "obrigatório", "multa", "a Receita exige este histórico", "guarde 10 anos", "oficial".
