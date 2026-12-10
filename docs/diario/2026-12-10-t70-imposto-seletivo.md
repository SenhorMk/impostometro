# 10/12/2026 · T70: Imposto Seletivo

**Pedido**: depois de um vídeo do TikTok sobre o pacote fiscal (PL 6.155/2026), Mateus pediu para colocar o Imposto Seletivo no site, sem inventar alíquota.

## Escopo
- Deixar o site pronto para o IS: tela, lista de produtos por NCM, fonte (MP 1.399/2026) e aviso de que o valor sai quando a Receita publicar.
- Achado no caminho: produto com IS dava erro e nem a CBS/IBS saía. Corrigido para a revenda.

## Fontes
- Calculadora oficial 1.7.3 (tabelas V0074): tabelas `ALIQUOTA_AD_VALOREM*`, `ALIQUOTA_AD_REM*`, `CLASSIFICACAO_TRIBUTARIA` do IS (CST 000 a 600; `200007` revenda) e erros `REG-013`/`REG-035`.
- MP 1.399/2026 (Congresso Nacional), resumo da Fenacon (06/11/2026), notícia da Câmara de 09/12/2026 (PL 6.155/2026 incorporou a MP).
- Tabela de CFOP (convênio SINIEF s/nº de 1970): `x102`, `x104`, `x106`, `x403`, `x405` são vendas de mercadoria adquirida de terceiros. **Suposição:** nota de revenda usa esses CFOPs; revisão contábil pendente.

## Implementação
Ver o ticket [T70](../tickets/T70-imposto-seletivo.md). Nada em `src/motor/` mudou.

## Comandos e resultados
- `npm test`: 307 passaram, 0 falharam.
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`: OK (`/imposto-seletivo` estática).
- Calculadora oficial em Java 1.7.3: o build Docker falhou atrás do proxy (PKIX); contorno = `mvn dependency:go-offline` no host, `mvn -o package` num container `maven:3.9-eclipse-temurin-25` com `~/.m2` montado, e o banco montado a partir dos scripts Flyway do repositório da Receita (B0001 + V0002…V0074, cada V numa transação, chaves estrangeiras desligadas). Conferência do banco: `exportar-tabelas.mjs` gerou `tabelas.json` **idêntico** ao do repositório, e `exportar-codigos.ts` sem a mudança gerou `codigos-oficiais.json` idêntico.
- `npm run porte:comparar`: 1.539 de 1.539 idênticos. `testes-dourados/dourados.py`: 30 OK. `testes-dourados/atividades.py`: 52 OK.
- Prints: `/mnt/project-files/telas-site/imposto-seletivo/` (pergunta, fabricação, revenda, busca "cerveja", página e lista; celular e computador).

## LGPD
O CFOP passa a ir ao servidor no cálculo do lote. É código fiscal da operação, não dado pessoal; nada é guardado a mais. Sem mudança em `privacidade.ts` nem em `VERSAO_TERMOS`.

## Limitações
- Quem fabrica, extrai ou importa continua "não calculado" até a Receita publicar as alíquotas do IS na calculadora.
- Revenda por CFOP fora da lista (ex.: 5.115 consignação) fica "não calculado".
- Revisão contábil pendente.
