# T73 · Melhorias do relatório de saúde: conversão, busca, estado/cidade e proteção do banco

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. **1 SQL** (`supabase/migrations/20261214120000_protecao_banco.sql`), rodar depois do deploy. Sem variável nova. Sem mudança no porte. Diário: [`../diario/2026-12-14-t73-saude-site-banco.md`](../diario/2026-12-14-t73-saude-site-banco.md) |
| Marco e prioridade | B · P0 (conversão) |
| Depende de | T10 (busca), T22 (funil), T38 (erros da calculadora), T71 (segurança) |
| Responsável | Agente de site. Mateus aprova no PR e cola o SQL |

Como empresário que fez a simulação grátis, quero ver logo o próximo passo (calcular as notas do mês, guardar), achar o que vendo mesmo escrevendo do meu jeito e nunca ver erro por causa de estado e cidade.

## Origem

Relatório de saúde de 14/12/2026 (depois do post do LinkedIn, ~3.300 pessoas em 6 dias): 60% das visitas fazem um cálculo, mas só 2 contas novas e nenhuma visita a `/importar`; 986 buscas sem resultado; 1 erro REG-018 (cidade do RJ com estado RR); avisos do Supabase sobre `contar_evento` público e FKs sem índice. O Mateus pediu para corrigir tudo.

## O que foi feito (técnico)

- **Próximo passo no resultado** (`components/Calculadora.tsx` → `ProximoPasso`, `components/Resultado.tsx` com o slot `proximoPasso`): botões "Calcular minhas notas" (`/importar`), "Criar conta grátis" (`/entrar`, some quando o cálculo foi guardado) e "Ver um mês de exemplo". O histórico deixa de mostrar o convite antigo ("Com uma conta...").
- **Busca** (`lib/busca.ts`, `lib/codigos.ts`, fora de `src/motor/`):
  - `singular()` / `noSingular()` / `contem()`: singular e plural se acham ("lençol" ↔ "lençóis", "serviço" ↔ "serviços").
  - `corrigirDigitacao()`: uma letra trocada, faltando ou sobrando ("represetante", "engenhria"); vocabulário do dicionário (navegador) e das descrições oficiais (servidor).
  - `buscarCodigosParecidos()`: sem resultado exato, tenta sem as palavras que atrapalham (mantém as mais raras, nunca uma palavra sozinha e comum). Volta com `parecido: true` e a tela mostra "Parecidos nas tabelas oficiais (confira se é o seu caso)". O agente de IA (`buscarClassificacaoFiscal`) segue com a própria busca ampliada, que já avisa `buscaAmpliada`.
  - `pareceCnae()`: 7 números = CNAE; a tela explica que a busca é pelo que se vende.
  - Lista vazia mostra 4 atalhos (consultoria, serviços administrativos, representante, aulas).
  - `dados/atividades.json`: 6 atividades novas com códigos das tabelas oficiais e `000001` (sem tratamento especial no código): representante comercial (NBS 102010000), serviços administrativos (118064000), consultoria empresarial (114011100), academia/personal (126023000), aulas particulares/cursos livres (122051900), roupa de cama, mesa e banho (NCM 63023100). Sinônimos novos em restaurante (almoço, marmita), software sob encomenda (web), informática (hardware), engenharia (elétrica, mecânica). As 58 atividades calculam no porte.
- **Registro de busca sem resultado** só depois de 2 s sem digitar (`registrar=1` em `/api/busca-oficial`), e gravado com a chave secreta (`lib/registro-buscas.ts`).
- **Estado e cidade**: trocar o estado já põe a capital e esvazia a lista; o botão confere se a cidade é do estado; `/api/calcular` recusa cidade de outro estado com mensagem simples (antes ia à calculadora e dava REG-018).
- **Funil pelo servidor**: `POST /api/funil` (limite 30/min por IP, só as 6 etapas do navegador) chama `contar_evento` com a chave secreta; `lib/funil.ts` não fala mais com o banco direto.
- **SQL `20261214120000_protecao_banco.sql`**: `contar_evento` só para `service_role`; tira a regra e a permissão de INSERT público de `buscas_sem_resultado`; tira TRUNCATE/TRIGGER/REFERENCES de anon e authenticated e SELECT de anon em `chaves_api`, `uso_api_diario` e `aprovacoes_assistente`; índices `calculos (empresa_id, usuario_id)` e `aprovacoes_assistente (empresa_id)`.
- **Speed Insights** (`@vercel/speed-insights` 2.1.1 em `components/MedicaoVisitas.tsx`, endereço sem `?` e `#`). LGPD: item `visitas` em `privacidade.ts` e `docs/lgpd.md`; `VERSAO_TERMOS` = `2026-12-14`.
- Ajuda (`dados/ajuda.ts`, guia "Simular"): 3 dicas novas (singular/plural e parecidos, CNAE, "Calcular minhas notas").

## Critérios de aceite

- [x] Depois de um cálculo grátis aparecem "Calcular minhas notas", "Criar conta grátis" (sem conta) e o exemplo.
- [x] "lençol", "representante", "consultoria adm", "educação física", "musculação", "aulas", "almoço", "hardware", "web" e "represetante" acham uma atividade (teste `busca-tolerante.test.ts`).
- [x] "engenharia elétrica" mostra parecidos marcados para conferir; "8211300" mostra o aviso de CNAE.
- [x] Trocar para RR leva à capital (1400100); `/api/calcular` com cidade 3304557 e UF RR responde 400 com mensagem simples.
- [x] Busca registrada só depois da pausa; funil por `/api/funil` (204; "assinatura" recusada com 400).
- [x] Lint, 330 testes, tipos e build passam; telas conferidas em celular (iPhone 13) e computador (1366 px).
- [ ] Mateus cola o SQL depois do deploy e liga o Speed Insights na Vercel.
- [ ] Revisão por contador das 6 atividades novas (classificação é decisão de quem emite a nota).

## Fora do escopo

- Proteção contra senhas vazadas do Supabase Auth: só existe no plano Pro do Supabase. Ligar quando o banco for para o Pro.
- Busca pelo CNAE com tabela CNAE → NCM/NBS: precisa de tabela oficial do IBGE (CONCLA) e de revisão contábil; por ora a tela explica.
