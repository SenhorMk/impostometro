#!/usr/bin/env bash
# Teste local (T49): 20 inscrições SIMULTÂNEAS do mesmo e-mail viram UMA linha.
# Uso: PGDATABASE=lista_teste supabase/testes/lista_espera_concorrencia.sh  (depois de lista_espera_teste.sql)
set -euo pipefail
psql -qtAc "truncate public.lista_espera, public.lista_espera_limite"
saida=$(mktemp -d)
for i in $(seq 1 20); do
  psql -qtA -c "set role service_role" -c "select public.lista_espera_inscrever('mesmo@exemplo.com', 'v1', 'site', md5('$i') || md5('x$i'))" > "$saida/$i" &
done
wait
resumo=$(cat "$saida"/* | grep -v '^SET$' | sort | uniq -c | tr -s ' ')
linhas=$(psql -qtAc "select count(*) from public.lista_espera where email = 'mesmo@exemplo.com'")
rm -rf "$saida"
echo "respostas:$resumo | linhas: $linhas"
[[ "$linhas" == "1" && "$resumo" == *"1 nova"* && "$resumo" == *"19 existente"* ]] || { echo "FALHOU"; exit 1; }
echo "concorrência: ok"
