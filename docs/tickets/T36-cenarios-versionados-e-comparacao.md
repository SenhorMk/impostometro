# T36 · Comparar cenários da mesma análise preservando premissas

| Campo | Valor |
|---|---|
| Status | ✅ Código pronto; comparação também entre cálculos do histórico |
| Marco | C |
| Prioridade | P1 após primeira entrega paga |
| Pontos | 3 |
| Depende de | T18, T35, T27 |
| GitHub | https://github.com/SenhorMk/impostometro/issues/23 |

## História

Como usuário, quero entender quanto o resultado muda quando altero uma premissa ou uso outra versão, mantendo a mesma base de comparação.

## Estado existente

Há motor versionado e proposta de histórico. Este ticket não implementa os tributos atuais do T31 nem créditos de compras do T26.

## Escopo

- Criar cenário original e cenário alternativo com origem e alterações explícitas.
- Apresentar diferenças absolutas e relativas quando matematicamente definidas.
- Separar variação das vendas, das premissas e das regras, sem sugerir causalidade fiscal indevida.

## Critérios de aceite

- [x] Cenários comparáveis usam o mesmo conjunto de notas ou explicam quais documentos e itens mudaram. (itens casados por chave + número; nota que só existe de um lado aparece listada e num grupo separado)
- [x] Resultado original permanece imutável; o novo cenário registra versões, autor e alterações. (imutável e com versões e alterações: sim; autor: na tela é sempre quem está logado e o histórico guarda cada revisão na conta dela, mas a comparação entre análises salvas no histórico ainda não existe) (01/12: também entre cálculos salvos no histórico; o autor é a própria conta, já que o histórico é por conta)
- [x] Diferenças em reais e percentuais reconciliam com os cenários; base zero ou cálculo incompleto tem tratamento explícito. (os grupos somam a diferença total ao centavo; sem percentual quando o original é zero; item calculado só de um lado fica "não comparável")
- [x] Comparação identifica mudanças de data, alíquotas e classificação; não rotula duas vendas distintas como efeito da reforma. (também versão da calculadora; mais de uma mudança no mesmo item não é dividida entre as causas)
- [x] Se entrar valor de referência externo, sua origem é informada pelo usuário e não é inventada pelo sistema. (nesta versão não entra nenhum valor externo: só os dois resultados da calculadora)
- [x] Relatório exportado preserva as mesmas diferenças e limitações exibidas na tela. (seção "Comparação" no PDF e "Planilha da comparação" em CSV, com os mesmos números, grupos e avisos)

Verificado em: testes automáticos (`cenarios.test.ts`, amostras sintéticas) e site local no computador e no iPhone 13 (revisão 1 × revisão 2 com uma classificação mudada: −R$ 11,80, −50,00%, iguais na tela, no PDF e na planilha). Não verificado em produção nem com conta real.

## Verificação

Cenários iguais, uma premissa alterada, versão distinta, cobertura diferente e base zero; reabertura e exportação.

## Fora do escopo

Apurar PIS/Cofins/ICMS/ISS automaticamente, estimar créditos ou recomendar preço ideal e economia tributária garantida.

## Referências e implementação

Origem: [relatório e ajuste orgânico](../estrategia-assinatura.md). Ordem e critérios dos marcos: [plano de implementação](../plano-implementacao.md).

Relacionados: T31, T26.

Arquivos ou destinos previstos: `site/src/lib/motor.ts`, `site/src/lib/lote.ts`, `docs/estrategia-assinatura.md`.

Skills: as pertinentes de [`docs/skills.md`](../skills.md), consultadas antes da execução.

Os critérios desta revisão medem a entrega no ambiente indicado. Código em PR, teste simulado e configuração salva não significam validação em produção. Em tickets usados por dois marcos, registrar separadamente quais critérios de cada marco foram verificados.

Não contratar recursos pagos nem enviar mensagens a terceiros sem autorização. Não alterar o motor para atender a requisitos de interface ou relatório. Registrar evidências, limitações e próximo passo no diário.

---
[← Todos os tickets](README.md) · [Plano de implementação](../plano-implementacao.md)
