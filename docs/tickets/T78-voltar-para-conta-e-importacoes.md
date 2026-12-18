# T78 · Caminho de volta para a conta e importações guardadas à vista

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL, sem variável, sem mudança no porte. Diário: [`../diario/2026-12-18-t78-voltar-para-conta.md`](../diario/2026-12-18-t78-voltar-para-conta.md) |
| Marco e prioridade | B · P1 (UI/UX) |
| Depende de | T45 (área da conta), T18/T43 (histórico), T62 (várias empresas), T77 (ferramentas) |
| Responsável | Agente de site. Mateus aprova no PR |

Como pessoa logada que saiu da conta para importar notas ou usar uma ferramenta, quero um caminho claro de volta para a minha conta. Como quem importa todo mês, quero saber que o resultado já ficou guardado, achar as importações antigas e começar uma nova sem confusão.

## Origem

18/12/2026, Mateus, importando as notas de demonstração logado: "tô sentindo falta de um botão de voltar e o menu ali do lado, como que eu faço pra voltar pro perfil?" e "quando eu saio e entro de novo tá na mesma página das notas, tem que ter um menu pra selecionar o histórico e eu poder criar mais".

## O que foi feito (técnico)

- `components/BarraConta.tsx`: faixa logo abaixo do cabeçalho (dentro do `<header>` fixo), só para quem está logado e fora de `/conta`, `/entrar` e `/oauth`. "← Voltar para {última seção da conta}" + atalhos Painel do mês, Histórico, Pendências e Empresas (nomes de `SECOES`). A última seção é anotada pelo `PainelConta` em `sessionStorage` (`CHAVE_ULTIMA_SECAO`), só nesta aba.
- `/importar` (`Importador.tsx`):
  - aviso logo acima do resultado: "✓ Guardado no histórico de {empresa}" com "Ver no histórico →" (abre a própria importação), Painel do mês, Pendências e "Importar outro mês"; "Guardando…", falha e "sem login não fica guardado" também aparecem;
  - barra "Importação em andamento/calculada" com "+ Nova importação" e "Importações guardadas";
  - texto sob "Guardar no histórico de": guarda sozinho ao calcular;
  - "Recomeçar" virou "Tirar os arquivos e recomeçar".
- `components/ImportacoesGuardadas.tsx`: no começo de `/importar`, para quem está logado, as 5 importações mais recentes (título, empresa, período, total) com link para abrir cada uma no histórico.
- `PortaoAssinante.tsx`: `<Importador key={useRouter().bfcacheId}>`. Com `cacheComponents`, o Next 16 guarda a página como estava ao sair (React `<Activity>`); entrar de novo por um link agora começa uma importação nova, e o botão voltar do navegador continua mantendo o resultado (docs: `01-app/02-guides/preserving-ui-state.md`, `use-router.md#bfcacheid`).
- `lib/historico-navegador.ts`: `salvarNoHistorico` devolve também o `id` do cálculo (`insert(...).select("id")`; a RLS de leitura já cobre a própria linha).
- `Historico.tsx`: `/conta/historico?abrir=<id>` mostra todas as empresas, abre o cálculo e rola até ele; o endereço volta a `/conta/historico`.
- `dados/ajuda.ts`: guia "Importar" explica o guardar automático, "+ Nova importação", a lista e a faixa de volta.

## Critérios de aceite

- [x] Logado, em qualquer página fora da conta, há um "Voltar para..." visível e atalhos da conta (computador e celular).
- [x] Depois de calcular em `/importar`, a tela diz que o resultado foi guardado, em qual empresa, com link direto para ele.
- [x] Entrar de novo em `/importar` por um link mostra a página limpa e as importações guardadas; "+ Nova importação" sempre à vista quando há arquivos.
- [x] Nenhum cálculo novo nem dado novo guardado (LGPD: nada muda no que é coletado; `sessionStorage` só guarda o endereço da seção).
- [x] Lint, testes, tipos e build passam; conferido em 1366 px e Pixel 7 com Supabase simulado e as notas fictícias de demonstração.
- [ ] Mateus aprovar no PR.
