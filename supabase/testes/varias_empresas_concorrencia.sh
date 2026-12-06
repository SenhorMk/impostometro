#!/usr/bin/env bash
# Teste local (T60): 20 cadastros SIMULTÂNEOS de empresa na mesma conta não furam o teto.
# Uso: PGDATABASE=empresas_teste supabase/testes/varias_empresas_concorrencia.sh  (depois de varias_empresas_teste.sql)
set -euo pipefail
conta='dddddddd-0000-0000-0000-000000000000'
psql -qtAc "insert into auth.users (id, email) values ('$conta', 'd@exemplo.com') on conflict do nothing"
psql -qtAc "delete from public.empresas where usuario_id = '$conta'"
teto=$(psql -qtAc "select public.limite_empresas_por_conta()")
# começa a 10 do teto e manda 20 de uma vez: só 10 podem entrar
psql -qtA -c "select set_config('request.jwt.claim.sub', '$conta', false)" -c "set role authenticated" \
  -c "insert into public.empresas (apelido, uf, municipio, regime) select 'Base ' || g, 'SP', 3550308, 'regular' from generate_series(1, $teto - 10) g" > /dev/null
saida=$(mktemp -d)
for i in $(seq 1 20); do
  psql -qtA -c "select set_config('request.jwt.claim.sub', '$conta', false)" -c "set role authenticated" \
    -c "insert into public.empresas (apelido, uf, municipio, regime) values ('Nova $i', 'SP', 3550308, 'regular')" > "$saida/$i" 2>&1 &
done
wait
recusadas=$(grep -l "chegou a" "$saida"/* | wc -l)
rm -rf "$saida"
linhas=$(psql -qtAc "select count(*) from public.empresas where usuario_id = '$conta'")
echo "teto: $teto | empresas: $linhas | recusadas: $recusadas"
[[ "$linhas" == "$teto" && "$recusadas" == "10" ]] || { echo "FALHOU"; exit 1; }
echo "concorrência: ok"
