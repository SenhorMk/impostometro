# Registro de atividades (trilha de auditoria, T48)

Pedido do Mateus (01/12/2026): "todo o site possa ser mapeado e registrado histórico". O site passa a guardar **quem fez o quê e quando** nas ações importantes, num registro que ninguém de fora consegue alterar nem apagar, nem a própria pessoa.

## Como funciona, em uma frase

Cada ação importante gera uma linha na tabela `registro_atividades` do Supabase. Quem grava é o **banco** (por gatilhos, sozinho, na hora em que a ação acontece) ou o **servidor do site** (para o que o banco não vê). O navegador da pessoa só consegue **ler** as linhas dela.

## Mapa: o que fica registrado e quem registra

| Ação | Tipo no registro | Quem grava | O que vai junto |
|---|---|---|---|
| Criar conta | `conta_criada` | banco (gatilho em `auth.users`) | forma de entrar (e-mail, Google) |
| Confirmar o e-mail | `email_confirmado` | banco | nada |
| Entrar (senha, link, código ou Google) | `login` | banco (gatilho em `auth.sessions`) | aparelho, sistema e navegador resumidos; IP mascarado |
| Sair, ou o acesso vencer | `sessao_encerrada` | banco | nada |
| Criar ou trocar a senha | `senha_criada` / `senha_trocada` | banco | nada (a senha nunca) |
| Pedir senha nova ("esqueci") | `senha_nova_pedida` | banco | nada |
| Pedir e concluir troca de e-mail | `troca_email_pedida` / `email_trocado` | banco | nada (os e-mails não) |
| Aceitar termos e privacidade | `termos_aceitos` | banco | versão |
| Salvar, mudar ou apagar a empresa | `empresa_salva` / `empresa_alterada` / `empresa_apagada` | banco | regime e estado; ao mudar, **só o nome** dos campos |
| Guardar, anotar ou apagar cálculo | `calculo_salvo` / `calculo_anotado` / `calculo_apagado` | banco | id do cálculo, origem, quantos itens |
| Assinatura muda (pedido, pagamento, atraso, estorno, cancelamento) | `assinatura_mudou` | banco (gatilho em `assinaturas`, que só o servidor e o webhook gravam) | situação de antes e depois, validade |
| Baixar meus dados | `dados_baixados` | banco | nada |
| Importar notas (com a conta aberta) | `importacao` | servidor (`/api/calcular-lote`) | quantas notas e itens (nunca valores nem chaves) |
| Assistente de IA usa uma ferramenta privada (T67) | `assistente_ia` (resultado `ok`, `negado` ou `erro`) | servidor (`/api/mcp/conta`) | nome da ferramenta e id do assistente (cliente OAuth); nunca a pergunta, números ou notas; IP mascarado |
| Mudar as permissões dos assistentes (T67) | `assistente_permissoes` | servidor (`/api/conta/assistentes`) | quantas ferramentas ligadas, se pode guardar e se são todas as empresas |
| Criar ou revogar chave de API (T68) | `chave_api_criada` / `chave_api_revogada` | servidor (`/api/conta/chaves`) | nada (nem a chave nem o nome) |
| Aprovar ou recusar um pedido do assistente de IA (T69) | `aprovacao_aprovada` (resultado `erro` se a ação falhou) / `aprovacao_recusada` | servidor (`/api/conta/aprovacoes`) | só a ação (`guardar_importacao` ou `apagar_calculo`); nunca o resumo nem os números |
| Pedido barrado | `bloqueio` (resultado `negado`) | servidor | motivo (muitos pedidos, sem assinatura, prévia, aviso falso do Asaas, webhook sem token) e rota; IP mascarado |
| Apagar a conta | (os registros da conta somem junto) | banco | o total do dia fica em `lgpd_registro`, sem identificar |

O que **não** fica: simulação grátis anônima (não tem de quem), valores de venda, conteúdo das notas, e-mails, CPF/CNPJ, senhas. Tentativas de senha errada ficam nos registros do próprio Supabase (painel → Logs → Auth), que no plano grátis duram pouco; o banco não as vê.

## Segurança do registro

- **Imutável**: a pessoa logada só tem permissão de leitura (RLS: só as próprias linhas). Gravar, alterar e apagar é recusado (testado).
- **Nunca derruba o site**: se o registro falhar, a ação continua; ele só não grava.
- **Não enche**: no máximo 500 registros por conta por dia e 5.000 sem conta por dia; bloqueios repetidos do mesmo IP viram 1 registro a cada 10 minutos.
- **Prazo**: 6 meses, apagados todo dia às 03h37 (UTC) pela tarefa `limpar_registro_atividades`.

## Onde ver

- **A pessoa**: Minha conta → Acesso e segurança → "Atividade da conta" (últimos 30, com "Ver mais"). Trocas de senha/e-mail e bloqueios aparecem destacados. Também vai no "Baixar meus dados".
- **O Mateus**: Supabase → SQL Editor, com as consultas abaixo.

## Consultas prontas (SQL Editor)

Últimas 100 atividades do site:

```sql
select criado_em at time zone 'America/Sao_Paulo' as quando, tipo, resultado, origem, detalhe, ip, usuario_id
from public.registro_atividades order by criado_em desc limit 100;
```

Tudo de uma conta (troque o e-mail):

```sql
select r.criado_em at time zone 'America/Sao_Paulo' as quando, r.tipo, r.resultado, r.detalhe, r.ip
from public.registro_atividades r join auth.users u on u.id = r.usuario_id
where u.email = 'pessoa@exemplo.com' order by r.criado_em desc;
```

Bloqueios dos últimos 7 dias, por motivo (mostra se alguém está tentando abusar):

```sql
select detalhe->>'motivo' as motivo, detalhe->>'rota' as rota, count(*) as vezes, count(distinct ip) as redes
from public.registro_atividades
where tipo = 'bloqueio' and criado_em > now() - interval '7 days'
group by 1, 2 order by vezes desc;
```

Resumo do dia por tipo:

```sql
select tipo, count(*) from public.registro_atividades
where criado_em >= date_trunc('day', now()) group by 1 order by 2 desc;
```

## Arquivos

- SQL: `supabase/migrations/20261201220000_registro_atividades.sql` (tabela, gatilhos, limpeza).
- Servidor: `site/src/lib/auditoria.ts` (importação e bloqueios).
- Tela: `site/src/components/conta/AtividadeConta.tsx`; textos em `site/src/lib/atividades.ts`.
- LGPD: item "Registro de atividades da conta" em `site/src/lib/privacidade.ts` e em [`lgpd.md`](lgpd.md).

## Para acrescentar uma ação nova

1. Se for uma tabela do banco: acrescente um caso em `auditar_tabelas()` (SQL novo) e o gatilho. Se for algo do servidor: chame `registrarBloqueio` ou crie uma função em `auditoria.ts`.
2. Nunca ponha dado pessoal no `detalhe` (só quantidades, ids internos, nomes de campos).
3. Dê um título em português em `site/src/lib/atividades.ts` e acrescente a linha no mapa acima.
