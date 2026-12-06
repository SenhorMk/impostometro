# Entrega T60, fase 2: teste com fotos reais de notas (06/12/2026)

Ticket: [T60](../tickets/T60-preencher-simulacao-pela-foto-da-nota.md), seção "Teste com fotos reais".

## Escopo

O Mateus não tinha nota em mãos e pediu para testar com notas da internet. Revisão do PR #65: imagem fictícia não conta como teste real. Aqui: fotos reais de cupom de mercado e DANFEs de exemplo, conferência número por número, ajustes. O teste no celular (Android/iPhone, 4G) continua pendente.

## Fontes

- 84 fotos de celular de cupons NFC-e reais: repositório público `GabrielFonseca02/restaurante-stock-bot` (`receipts/cupom-0*.jpeg`). Usadas só no container de teste, **não** foram para o repositório (têm CNPJ de lojas).
- 1 cupom escaneado: `ccasilva` (`cut_2_sem_qr_code.png`).
- DANFEs de exemplo do `br_danfe` (leiautes antigo e novo da reforma, dados fictícios, chave com DV inválido), renderizados e "fotografados" por script (inclinação, desfoque, sombra, JPEG).
- `zxing-wasm` 3.1.8 (MIT): README do pacote (`prepareZXingModule` + `locateFile`).

## Implementação

- `leitura-nota.ts`: chave só em fronteira de grupo; `lerValorTotal` com votação e confirmação pela linha do pagamento; mais rótulos ("total R$", "valor a pagar"); NCM do leiaute novo (`[NCM 8 dígitos]`); NFC-e não lista produtos; `vezesValor` no resultado.
- `leitura-nota-navegador.ts`: QR pelo `BarcodeDetector` e, sem chave, pelo zxing (1× e 2×).
- `copiar-ocr.mjs`: copia `zxing_reader.wasm` e a licença para `public/ocr/`.
- `LerFotoNota.tsx`: aviso "lido em um só lugar da nota"; dica de fotografar de perto o quadro de produtos do DANFE.
- `privacidade.ts`, `docs/lgpd.md`, `docs/seguranca.md`: zxing citado. O fluxo de dados não mudou (tudo no aparelho), por isso `VERSAO_TERMOS` fica em 2026-12-06.

## Comandos e resultados

- `npm test`: 235 testes, 0 falhas (15 da leitura da nota).
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`: ok.
- Lote OCR (Node + tesseract.js, mesmos parâmetros do site) e zxing (Node): números na tabela do ticket.
- Navegador (Playwright, `next start`, Chromium sem `BarcodeDetector`, 390 px e 1280 px): QR lido pelo zxing, nenhum pedido a outro domínio.

## Limitações

- Fotos de um só repositório (mercados de GO, mesma impressora): outros cupons podem ler pior ou melhor.
- DANFE fotografado: só simulação; foto real de DANFE na internet só achamos borrada.
- Um dígito trocado continua possível em qualquer foto; a conferência da pessoa segue obrigatória.
- Tempo de leitura no celular e no 4G: não medido aqui.
