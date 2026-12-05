/**
 * Gera a prévia do e-mail de confirmação da lista de espera (T54) em HTML, com links de exemplo.
 *   node scripts/email/previa-confirmacao.ts [saida.html] [endereço do site]
 * Sem o endereço, usa https://calculareforma.mkautobots.site (o logo vem de lá).
 * Para ver o logo sem internet: sirva site/public (ex.: python3 -m http.server 8099 -d public) e
 * passe http://localhost:8099 como endereço.
 */
import { writeFileSync } from "node:fs";
import { montarEmailConfirmacao } from "../../src/lib/email-lista-espera.ts";

const [saida = "previa-confirmacao.html", endereco = "https://calculareforma.mkautobots.site"] = process.argv.slice(2);
const site = new URL(endereco);
const exemplo = "3f2c7a9e-1b4d-4c8e-9a0f-123456789abc";
const email = montarEmailConfirmacao({
  linkConfirmar: new URL(`/lista-espera/confirmar#t=${exemplo}.1796731200.${"ab".repeat(32)}`, site).href,
  linkSair: new URL(`/lista-espera/sair#t=${exemplo}.${"cd".repeat(32)}`, site).href,
  site,
  validadeHoras: 48,
});
writeFileSync(saida, email.html);
console.log(`Assunto: ${email.assunto}\nHTML: ${saida}`);
