-- T73 · Proteção do banco depois do relatório de saúde de 14/12/2026.
--
-- Rode DEPOIS do deploy do PR do T73 (o site novo já conta o funil e grava as buscas pelo
-- servidor). Se rodar antes, nada quebra para o visitante: só o contador do funil e o registro
-- de buscas param de somar até o deploy entrar.
--
-- O que muda:
--  1. contar_evento(): só o servidor do site (chave secreta) chama. Antes, qualquer pessoa com
--     a chave pública podia somar visitas falsas no funil (aviso do Supabase 0028
--     "anon_security_definer_function_executable"). O navegador agora passa por /api/funil,
--     que tem limite por IP.
--  2. buscas_sem_resultado: a chave pública deixa de gravar. Quem grava é o servidor, com a
--     chave secreta, depois que a pessoa para de digitar. Evita lixo na tabela.
--  3. chaves_api, uso_api_diario e aprovacoes_assistente: tira de anon (visitante) e de
--     authenticated as permissões que ninguém usa (TRUNCATE, TRIGGER, REFERENCES) e de anon
--     também o SELECT. Hoje a API do Supabase não oferece TRUNCATE, mas a permissão não
--     deveria existir (defesa em profundidade). A pessoa logada continua lendo as PRÓPRIAS
--     linhas pelas regras de RLS de sempre.
--  4. Índices das duas chaves estrangeiras sem índice (aviso 0001 "unindexed_foreign_keys"):
--     apagar uma empresa fica rápido mesmo com muitos cálculos.
--
-- Não muda dado nenhum e não apaga nada. Pode rodar mais de uma vez.

-- 1. Funil só pelo servidor
revoke all on function public.contar_evento(text) from public, anon, authenticated;
grant execute on function public.contar_evento(text) to service_role;

-- 2. Buscas sem resultado só pelo servidor
drop policy if exists registrar_busca_sem_identificacao on public.buscas_sem_resultado;
revoke all on table public.buscas_sem_resultado from anon, authenticated;
grant insert on table public.buscas_sem_resultado to service_role;

-- 3. Permissões que sobravam
revoke truncate, trigger, references on table public.chaves_api, public.uso_api_diario, public.aprovacoes_assistente
  from anon, authenticated;
revoke select on table public.chaves_api, public.uso_api_diario, public.aprovacoes_assistente from anon;

-- 4. Índices das chaves estrangeiras
create index if not exists calculos_empresa_usuario_idx on public.calculos (empresa_id, usuario_id);
create index if not exists aprovacoes_assistente_empresa_idx on public.aprovacoes_assistente (empresa_id);
