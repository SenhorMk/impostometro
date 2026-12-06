# 06/12/2026 · T60: preencher a simulação pela foto da nota

## Escopo

Pedido do Mateus (06/12): "fazer a leitura de imagem talvez das notas fiscais". Direção da coordenação: a foto só **preenche** a simulação, a pessoa confere antes de calcular, custo perto de zero, imagem não é guardada. Ticket: [`../tickets/T60-preencher-simulacao-pela-foto-da-nota.md`](../tickets/T60-preencher-simulacao-pela-foto-da-nota.md).

## Fontes e skills

- Documentação do `tesseract.js` 7.0.0 em `site/node_modules/tesseract.js/docs/` (`api.md`, `local-installation.md`, `performance.md`): `corePath` precisa apontar para a pasta com todas as variantes; `langPath` sem barra no fim; padrão de PSM do tesseract.js é `SINGLE_BLOCK`.
- Leiaute da chave de acesso e do QR code da NFC-e (Manual de Orientação do Contribuinte da NF-e; QR v2 e v3 com `vNF` só na contingência). **Suposição:** formato v3 `chave|3|tpAmb|dia|vNF|tpIdDest|idDest|assinatura`; os testes cobrem v2 e v3, e o QR só complementa (a chave é conferida pelo DV de qualquer jeito).
- Next 16: `site/AGENTS.md` e a CSP sem nonce já documentada em `next.config.ts`.

## Implementação

- `site/src/lib/leitura-nota.ts`: entende o texto (chave com DV, QR, valor total, linhas de produto com NCM + CST + CFOP e conferência quantidade × unitário). Puro e testado.
- `site/src/lib/leitura-nota-navegador.ts`: abre a foto (EXIF, até 2.200 px), tenta `BarcodeDetector`, roda o Tesseract com os arquivos de `/ocr/`.
- `site/src/components/LerFotoNota.tsx`: botão, progresso, tela de conferência e "Usar na simulação". `Calculadora.tsx` recebe o preenchimento (NCM oficial, valor, UF) e mantém o cálculo no botão de sempre.
- `site/scripts/leitura-nota/copiar-ocr.mjs` no `predev`/`prebuild`: copia worker, núcleo WebAssembly, modelo do português e as licenças para `public/ocr/` (fora do git).
- CSP com `'wasm-unsafe-eval'`; LGPD (`privacidade.ts`, `lgpd.md`, `VERSAO_TERMOS` 2026-12-06); `seguranca.md`.

## Comandos e resultados

```
npm test                               # 202 de 202 passando (10 novos em leitura-nota.test.ts)
npm run lint                           # sem erros
npx next typegen && npx tsc --noEmit   # sem erros
npm run build                          # ok
```

Navegador (build de produção `next start`, Playwright, Pixel 7 e 1366 px), com uma foto fictícia inclinada, desfocada e amarelada de um DANFE (`/mnt/project-files/telas-site/t60/danfe-ficticio-foto.jpg`):

- Arquivos baixados: `worker.min.js`, `tesseract-core-relaxedsimd-lstm.wasm.js`, `por.traineddata.gz`, todos do próprio site. **Nenhum pedido a outro domínio.** Sem erro de CSP.
- Leitura em ~1,8 s. Chave `3527 0312 ... 1236` conferida (NF-e 4567, série 1, 03/2027, SP), valor total R$ 194,50, NCM 61091000 com R$ 100,00, NCM 10063011 **sem** valor: o OCR leu a quantidade como 2 em vez de 3 e o total como "jao.oo"; a conferência quantidade × unitário não fechou, então nada foi sugerido.
- Depois de "Conferi" + "Usar na simulação": campo "O que você vende?" = descrição oficial do NCM 61091000, valor 100,00, UF SP. Calcular: R$ 11,30.
- Telas: `/mnt/project-files/telas-site/t60/` (`celular-conferir.png`, `computador-conferir.png`, `celular-resultado.png`).

Achados no caminho: `PSM.AUTO` perdia a chave e as linhas de produto; filtro de canvas `grayscale/contrast` deixou o texto vazio; `<fieldset>` e texto truncado alargavam a página no celular (corrigido com `min-w-0` e quebra de linha).

## Limitações

- Testado só com imagem gerada. Falta foto real de DANFE e de cupom no Android e no iPhone (critério aberto no ticket).
- `BarcodeDetector` não existe no Safari nem no Chrome do Windows/Linux: ali vale só o OCR da chave impressa.
- Cupom de NFC-e não imprime NCM: a pessoa escolhe o produto na busca; a foto preenche o valor e a UF.
- Primeira leitura baixa ~6 MB (depois fica em cache). Em 4G fraco pode levar alguns segundos a mais.

## PR

[PR #65](https://github.com/SenhorMk/impostometro/pull/65)

## Revisão antes do merge (Codex)

Corrigida a troca de produto: ao escolher uma linha cujo valor não foi reconhecido, o campo é limpo. Antes, ele mantinha o valor da linha anterior. Conferência local: 202 testes, lint e tipos passaram. Build local limitado pelo ambiente Windows/Turbopack; o build da PR será conferido na CI Linux.

