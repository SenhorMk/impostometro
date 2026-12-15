// Confere todos os posts da agenda. Roda no pull request (CI) e no seu computador:
//   node marketing/ferramentas/verificar.mjs
// Também mostra a agenda em ordem de data, para revisar.

import { listarPosts, conferirPost } from "./agenda.mjs";

const posts = listarPosts();
const erros = posts.flatMap(conferirPost);

const linhas = posts.flatMap((p) =>
  Object.entries(p.redes).map(([rede, r]) => ({ quando: r.publicarEm, rede, pasta: p.pasta, titulo: p.titulo })),
).sort((a, b) => new Date(a.quando) - new Date(b.quando));

console.log(`Agenda: ${linhas.length} publicações em ${posts.length} posts\n`);
for (const l of linhas) {
  const data = new Date(l.quando).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  console.log(`  ${data}  ${l.rede.padEnd(9)}  ${l.pasta}  (${l.titulo})`);
}

if (erros.length) {
  console.error(`\n${erros.length} problema(s):`);
  for (const e of erros) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("\nTudo certo.");
