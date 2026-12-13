# Roteiro para o bot testar o site e gravar o vídeo de divulgação

Para um agente com navegador e gravação de tela. Tudo aqui usa só páginas públicas: **não precisa de conta, senha, e-mail nem pagamento.** Endereço: <https://calculareforma.mkautobots.site>.

## Antes de gravar (conferência, 2 minutos)

1. Abrir `/api/acesso`. Esperado: `"situacao":"previa"` e `"vendeAssinatura":false`. Se vier `entrar` ou `vendeAssinatura: true`, **parar**: o `MODO_ACESSO` da Vercel não está em `previa`.
2. Abrir `/demonstracao`. Esperado: total **R$ 18,59** e "5 incluídas". Outro valor sem uma versão nova da calculadora ou da alíquota = parar e avisar.
3. Abrir `/api/saude`. Esperado: resposta 200.

## Gravação (cerca de 60 a 90 segundos)

Tela de celular (390 × 844) para Reels/TikTok/Shorts; repetir em 1366 × 768 para YouTube/LinkedIn, se quiser.

| Cena | Ação | O que mostrar / legenda sugerida |
|---|---|---|
| 1 | Abrir a página inicial e esperar 2 s | "Em 2027 a CBS substitui o PIS e a Cofins. Quanto a sua empresa vai pagar?" |
| 2 | No campo "O que você vende?", digitar `pizzaria` devagar e escolher "Restaurante / pizzaria / lanchonete" | "Você diz o que vende, em português" |
| 3 | Valor `1000` (aparece R$ 1.000,00), estado SP, cidade São Paulo; clicar em "Calcular meu imposto de 2027" | resultado **R$ 67,80** (6,78%) e o selo "Seu setor tem redução de 40%" |
| 4 | Clicar em "Como chegamos nesse número" e rolar devagar | "A conta inteira, linha por linha, com o artigo da lei e a memória de cálculo oficial da Receita" |
| 5 | Clicar em "Ver um mês de exemplo calculado" | "Assinante: manda os XMLs do mês e vê tudo de uma vez" |
| 6 | Na demonstração, mostrar o total e a caixa "O que entrou na conta" | "Nota repetida e cancelada ficam de fora, com o motivo" |
| 7 | Abrir uma nota (clicar na linha da NF-e 1001) e depois "como chegamos nisso" do sabonete | "Cada item com a conta aberta" |
| 8 | Clicar em "Planilha (.csv para Excel)" | "Relatório pronto para mandar ao contador" (não clicar no PDF: abre a janela de impressão) |
| 9 | Voltar à página inicial, rolar até "Por setor" | "Saúde, educação e restaurantes pagam menos. Veja o seu setor" |
| 10 | Rolar até "Preço" | "Uma venda por vez é grátis, sem cadastro. Calcula Reforma by mkautobots" |

## Regras para o bot

- Não criar conta, não entrar com e-mail, não clicar em "Assinar" nem preencher a lista de espera (enviaria e-mail de verdade).
- Não inventar números na legenda: use só o que aparece na tela.
- Sempre dizer na legenda ou na descrição: "simulação com a calculadora oficial da Receita; o site não é do governo; a CBS de 2027 segue a Resolução do Senado nº 61/2026 e cada resultado mostra a data da tabela usada".
- Se a alíquota mudar depois de 15/12/2026, os valores das cenas 3 e 6 mudam: regrave e atualize este roteiro.

## Texto curto para a descrição do post

> Quanto a sua empresa vai pagar de CBS em 2027? Simule grátis, sem cadastro: você diz o que vende e vê a conta inteira, com a mesma lógica da calculadora oficial da Receita Federal. calculareforma.mkautobots.site
