# T60 · Preencher a simulação pela foto da nota (OCR no aparelho, com conferência)

| Campo | Valor |
|---|---|
| Status | 🟡 Código no [PR #65](https://github.com/SenhorMk/impostometro/pull/65) (06/12/2026). Diário: [`../diario/2026-12-06-t60-foto-da-nota.md`](../diario/2026-12-06-t60-foto-da-nota.md) |
| Marco e prioridade | C · P1 (conveniência na calculadora grátis; não bloqueia lançamento) |
| Depende de | T11 (simulação), T10 (`/api/codigos?codigos=` confere o NCM), T16 (mapa UF da chave) |
| Responsável | Agente de front-end. Nada manual para o Mateus: sem chave, sem variável, sem SQL |
| Decisão | Mateus, 06/12/2026, pediu "leitura de imagem das notas fiscais". Coordenação: a foto **só preenche** a simulação; a pessoa confere cada campo antes de calcular; custo perto de zero; imagem não é guardada |

Como empresário com a nota na mão, quero tirar uma foto do DANFE ou do cupom e ver os campos da simulação preenchidos, para não digitar NCM e valor; como dono, quero que nenhum número lido errado vire imposto calculado.

## Escolha técnica (e por que)

| Opção | Custo | Dado sai do aparelho? | Escolhida |
|---|---|---|---|
| **Tesseract.js (OCR em WebAssembly no navegador), arquivos servidos pelo site** | R$ 0 (só banda estática da Vercel, ~6 MB na 1ª leitura, depois cache) | não | ✅ |
| API de visão paga (Google Vision, Claude, OpenAI) | por imagem; precisa de chave nova | sim (operador novo, transferência internacional) | não (proposta futura, pedir antes) |
| Consultar a nota na Sefaz pela chave | R$ 0, mas portal com CAPTCHA; o serviço de distribuição exige certificado digital do destinatário | sim | não |
| Leitor de código de barras em WASM (zxing-wasm) | R$ 0, +1 MB | não | não por ora: `BarcodeDetector` nativo (Chrome Android/macOS) + OCR da chave impressa cobrem o caso |

A **chave de acesso** é o dado mais confiável da foto porque tem dígito verificador (módulo 11): chave lida errado é recusada, nunca "corrigida". Mas a chave não traz produto nem valor. Por isso o produto (NCM) e o valor vêm do texto do DANFE, com validações próprias, e sempre passam pela conferência da pessoa.

## Critérios de aceite

- [x] Botão "Tem a nota em mãos? Preencha pela foto" acima do formulário da calculadora (home). `<input type="file" accept="image/*">` sem `capture`, para o celular oferecer câmera **ou** galeria.
- [x] Leitura 100% no aparelho: `site/src/lib/leitura-nota-navegador.ts` (carregado só no clique, import dinâmico) + `tesseract.js` 7.0.0 com `workerPath`/`corePath`/`langPath` em `/ocr/` (mesma origem). Nenhum pedido a outro domínio (conferido no Playwright: lista de pedidos fora do site vazia).
- [x] `scripts/leitura-nota/copiar-ocr.mjs` copia `worker.min.js`, `tesseract-core*.wasm.js` e `por.traineddata.gz` (`@tesseract.js-data/por`, `4.0.0_best_int`, 1,4 MB) para `site/public/ocr/` no `predev`/`prebuild` (roda na Vercel). `public/ocr/` no `.gitignore` e no `globalIgnores` do ESLint.
- [x] Imagem redimensionada para no máximo 2.200 px (lado maior), girada pelo EXIF (`createImageBitmap(..., { imageOrientation: "from-image" })`), memória liberada no fim (`bitmap.close()`, `canvas.width = 0`). Limite de 25 MB e só `image/*`.
- [x] `PSM.SINGLE_BLOCK` + `preserve_interword_spaces=1`. **Achado:** `PSM.AUTO` separa os quadros do DANFE e perdeu a chave e as linhas de produto; filtro de canvas `grayscale/contrast` zerou o texto no Chromium. Os dois ficaram de fora (comentado no código).
- [x] `site/src/lib/leitura-nota.ts` (puro, testado em `leitura-nota.test.ts`, 15 testes depois da fase 2):
  - `chaveValida`/`lerChave`: 44 dígitos, cUF existente, mês 01–12, modelo 55/65, DV módulo 11. Devolve UF, mês, CNPJ/CPF do emitente, modelo, série e número.
  - `acharChaves`: junta blocos de 4 da mesma linha e da seguinte; troca letras parecidas (O→0, l→1, S→5...) **só** em palavras feitas apenas de dígitos e dessas letras; o DV barra o resto.
  - `lerCodigo`: QR da NFC-e (`?p=`); valor `vNF` só na contingência (v2: `chave|2|tpAmb|dia|vNF|...`; v3: `chave|3|tpAmb|dia|vNF|...`); chave pura do código de barras do DANFE. QR manda no valor sobre o OCR.
  - `acharValorTotal`: rótulos "VALOR TOTAL DA NOTA", "V. TOTAL DA NOTA", "Valor a pagar R$", "VALOR TOTAL R$"; valor na mesma linha (depois do rótulo) ou na linha de baixo (último valor da linha, porque o rótulo do total é o último quadro).
  - `acharItens`: bordas da tabela (`[ ] | / { } —`) viram espaço; padrão `NCM(8) CST/CSOSN(3–4) CFOP([1-7]xxx)`, que separa NCM de CEP, telefone e IE. Valor do item = 3º número com vírgula depois do CFOP **só se** `quantidade × unitário` fecha com ele (±1 centavo); senão `null` (pessoa digita).
- [x] NCMs achados conferidos em `GET /api/codigos?codigos=` (tabela oficial da calculadora). NCM inexistente aparece em vermelho e não pode ser escolhido.
- [x] Tela de conferência: dados da nota pela chave ("conferida pelo dígito verificador"), lista de produtos com descrição oficial, valor e a linha lida; campo de valor editável; texto bruto lido num `<details>`; caixa "Conferi o produto e o valor com a nota" obrigatória antes de "Usar na simulação".
- [x] "Usar na simulação" só preenche: escolhe o NCM oficial (com as classificações especiais do código, como na busca), o valor e, se marcado, a UF da chave. Limpa o resultado anterior e mostra "Preenchido pela foto... confira e clique em calcular". **O cálculo continua no botão de sempre**, pelo porte.
- [x] Nota com vários produtos: a simulação é de um produto por vez (aviso na tela); o valor total da nota só é sugerido quando há 0 ou 1 produto.
- [x] Sem leitura útil: mensagem com dicas (nota inteira, sem dobra, sem sombra) e o texto lido, sem travar a calculadora.
- [x] CSP: `'wasm-unsafe-eval'` em `script-src` (não libera `eval` de JS). Testado com o build de produção (`next start`): sem erro de CSP.
- [x] LGPD: tratamento "foto-nota" em `privacidade.ts`, linha e seção em `docs/lgpd.md`, `VERSAO_TERMOS` → `2026-12-06`. Sem log, Sentry, Analytics, funil ou `localStorage` da imagem/texto.
- [x] Testado no navegador (Pixel 7 e 1366 px, build de produção) com uma foto inclinada e desfocada de um DANFE fictício: chave, valor total (R$ 194,50), NCM 61091000 com R$ 100,00 e NCM 10063011 sem valor (OCR leu a quantidade errado, a conferência quantidade × unitário barrou). Leitura em ~1,8 s no container. Cálculo depois do preenchimento: R$ 11,30 (CBS + IBS de R$ 100,00 em SP).
- [x] **Fotos reais da internet (06/12, fase 2):** 84 fotos de celular de cupons NFC-e reais (repositório público `GabrielFonseca02/restaurante-stock-bot`, pasta `receipts/`, 960×1280, mercados de GO) + 1 cupom escaneado + DANFEs de exemplo do `br_danfe` (leiaute antigo e o novo da reforma, NT 2026.001) fotografados por simulação. Resultados na seção "Teste com fotos reais" abaixo.
- [x] QR code também sem `BarcodeDetector` (iPhone/Safari, Firefox, computador): `zxing-wasm` 3.1.8 (MIT), `zxing_reader.wasm` (~1 MB) servido de `/ocr/`, carregado só se o leitor nativo não achar chave; tenta no tamanho do canvas e ampliado 2× (até 3.000 px). Testado no Chromium sem `BarcodeDetector`: QR do cupom real lido, único pedido externo = nenhum.
- [ ] Teste com fotos reais de DANFE e de cupom NFC-e num celular Android e num iPhone (Mateus ou bot do vídeo). Medir tempo da 1ª leitura no 4G. **Continua aberto:** as fotos da internet não substituem o teste no aparelho.
- [ ] Confirmar que o `BarcodeDetector` lê o QR de uma NFC-e real no Chrome Android.

## Teste com fotos reais (06/12/2026, fase 2)

Conferido número por número contra cada foto (olhando a imagem), não só "achou algo".

| Item | Antes (PR #65) | Depois | Observação |
|---|---|---|---|
| Chave válida (OCR) | 13/85 | 13/85 | muitas fotos cortam a chave; nenhuma chave errada aceita (DV) |
| Chave válida (QR, zxing) | — | 23/84 | 1× e depois 2× |
| Chave válida (QR ou texto) | 13/85 | **31/84** | 0 conflito entre a chave do texto e a do QR |
| Valor total achado | 24/85 | **34/85** | 4 vieram do QR (contingência) |
| Valor total certo | — | 27 de 33 só-texto | erros: troca de 1 dígito (124,67×129,67; 39,48×34,49; 34,98×34,96; 32,80×32,90) e um DANFE borrado (pegou "3,00") |

- **Votação do valor:** `lerValorTotal` junta todos os rótulos (valor total, valor a pagar, total R$) e a linha do pagamento (cartão/débito/crédito/pix/TEF, só confirma). Valor visto em 2+ lugares: 2 errados em 13; visto em 1 só: 4 errados em 20. Por isso a tela avisa "Lido em um só lugar da nota: confira número por número" (`vezesValor === 1`) e diz "aparece em N lugares" quando ≥ 2.
- **Cupom NFC-e não tem NCM:** antes o leitor achava "NCM" falso em pedaços da chave/CNPJ. Agora NFC-e (modelo 65 na chave ou "consumidor eletrônica" no texto) não lista produtos; a pessoa escolhe o que vende na busca. Linhas com ≥ 7 grupos de 4 dígitos (chave) também são ignoradas.
- **Chave mais segura:** só aceita 44 dígitos que começam e terminam em fronteira de grupo (ou 45 com um dígito colado na ponta). A janela deslizante antiga aceitou uma chave com DV válido por acaso ("66831" lido no lugar de "6831").
- **DANFE do leiaute novo (reforma):** a descrição traz `[NCM 69041000]` e CST/CFOP empilhados; novo padrão `NCM 8 dígitos` busca o valor nas linhas vizinhas só se quantidade × unitário fecha. Render limpo: 3/3 NCMs com valor (R$ 1.200,00, R$ 1.425,00, R$ 450,00).
- **DANFE fotografado inteiro (A4):** valor total lido em 3 de 6 fotos simuladas (2 delas com 1 dígito errado, ambas com o aviso de "um só lugar"); produtos: 0. Foto **de perto** do quadro "Dados do produto": 5 de 6 NCMs achados (valor não fechou, a pessoa digita). Ler em 3.000 px em vez de 2.200 não melhorou. Daí a dica nova na tela: "no DANFE, fotografe de perto o quadro Dados do produto".
- **Não ajudou (ficou de fora):** ampliar a foto 2× para o OCR (chave 13→11); reler linhas com lista de caracteres permitidos.
- **No navegador** (build de produção, Chromium sem `BarcodeDetector`, como iPhone): cupom-057 → NFC-e GO nº 218010 e R$ 6,30 pelo QR; cupom-049 → chave pelo QR ampliado, valor R$ 58,42 com o aviso de "um só lugar" (o certo é R$ 28,42: exemplo de por que a conferência é obrigatória). Telas em `telas-site/t60/` do projeto.
- **Resposta ao Mateus:** serve qualquer nota com chave de acesso (DANFE ou cupom de mercado). Do cupom saem estado, número e valor; o produto (NCM) só vem do DANFE.

## Fora do escopo (próximos passos possíveis)

- **NFS-e (DANFSe)**: outro ticket trata a NFS-e; o leiaute do DANFSe nacional traz código de serviço e não NCM. Este leitor não tenta.
- **PDF do DANFE**: a pessoa que tem o PDF quase sempre tem o XML, que já vai na importação (T16). Ler PDF exigiria pdf.js (+1 MB).
- **Município**: a foto não dá o código IBGE com segurança; a pessoa escolhe a cidade (a UF vem da chave, opcional).
- **API de visão paga** para fotos ruins: só se os testes no celular mostrarem necessidade, e só com o OK do Mateus (custo, chave nova e operador novo na LGPD). O leitor de QR para Safari/iPhone (zxing-wasm) entrou na fase 2.

## Arquivos

- `site/src/lib/leitura-nota.ts`, `leitura-nota.test.ts`, `leitura-nota-navegador.ts`, `ufs.ts` (mapa cUF → sigla, agora compartilhado com `nfe.ts`)
- `site/src/components/LerFotoNota.tsx`, `Calculadora.tsx` (`preencherPelaFoto`)
- `site/scripts/leitura-nota/copiar-ocr.mjs`, `site/package.json` (`predev`, `prebuild`, `tesseract.js`, `@tesseract.js-data/por`, `zxing-wasm`)
- `site/next.config.ts` (CSP), `site/eslint.config.mjs`, `site/.gitignore`
- `site/src/lib/privacidade.ts`, `site/src/lib/contas.ts`, `docs/lgpd.md`, `docs/seguranca.md`

## Licenças

`tesseract.js`, `tesseract.js-core` e o modelo `por.traineddata` são Apache-2.0 (uso, cópia e distribuição livres, mantendo o aviso de licença, copiado para `/ocr/` junto dos arquivos: `LICENCA-tesseract.js.md`, `LICENCA-tesseract.js-core.txt` e `worker.min.js.LICENSE.txt`). `zxing-wasm` é MIT (`LICENCA-zxing-wasm.txt` em `/ocr/`). Nada disso toca a calculadora da Receita nem o porte (`src/motor/` intacto).
