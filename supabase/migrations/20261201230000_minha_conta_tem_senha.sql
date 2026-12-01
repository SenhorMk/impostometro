-- Minha conta: a pessoa já tem senha? (01/12/2026)
--
-- Conta criada pelo link do e-mail ou pelo Google não tem senha, e a pessoa só descobre quando
-- tenta entrar com uma. A área da conta usa esta função para avisar "Você ainda não tem senha".
--
-- Segurança e LGPD:
--  - devolve só verdadeiro ou falso, e só sobre a própria conta (auth.uid()); nunca a senha nem o código embaralhado;
--  - security definer porque auth.users não é legível pelo navegador; search_path vazio contra sequestro de nomes;
--  - só quem está logado pode chamar.
-- Sem esta função no banco, o site mostra o texto genérico de antes (nada quebra).

create or replace function public.minha_conta_tem_senha()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(u.encrypted_password, '') <> ''
  from auth.users as u
  where u.id = auth.uid();
$$;

revoke all on function public.minha_conta_tem_senha() from public, anon;
grant execute on function public.minha_conta_tem_senha() to authenticated;
