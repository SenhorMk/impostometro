// Confere uma vez por semana se os acessos do LinkedIn e do Instagram ainda valem.
// Se faltar pouco para vencer (ou já venceu), abre uma issue no GitHub com o passo a passo
// para renovar; o GitHub manda e-mail para o Mateus. Nunca imprime as chaves.
//
// Os dois acessos duram cerca de 60 dias. O LinkedIn só dá renovação automática para
// parceiros aprovados do programa de marketing, então a troca é manual (2 minutos).

import { abrirAviso as avisar, COMO } from "./avisos.mjs";

const DIAS_AVISO = 10;
const hoje = new Date();


async function linkedin() {
  const token = process.env.LINKEDIN_TOKEN;
  if (!token) return console.log("LinkedIn: sem LINKEDIN_TOKEN, pulei.");
  const id = process.env.LINKEDIN_CLIENT_ID;
  const segredo = process.env.LINKEDIN_CLIENT_SECRET;
  if (id && segredo) {
    // Inspeção oficial do token: diz se está ativo e quando vence.
    const r = await fetch("https://www.linkedin.com/oauth/v2/introspectToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: id, client_secret: segredo, token }),
    });
    const info = await r.json().catch(() => ({}));
    if (!r.ok || info.active === false) return avisar("Marketing: renovar o acesso do LinkedIn", COMO.linkedin("O acesso do LinkedIn venceu ou foi cancelado. Os posts do LinkedIn estão parados."));
    const vence = new Date(info.expires_at * 1000);
    const dias = Math.floor((vence - hoje) / 864e5);
    console.log(`LinkedIn: acesso ativo, vence em ${dias} dias.`);
    if (dias <= DIAS_AVISO) await avisar("Marketing: renovar o acesso do LinkedIn", COMO.linkedin(`O acesso do LinkedIn vence em ${dias} dias (${vence.toLocaleDateString("pt-BR")}). Renove antes para os posts não pararem.`));
    return;
  }
  const r = await fetch("https://api.linkedin.com/v2/userinfo", { headers: { Authorization: `Bearer ${token}` } });
  console.log(`LinkedIn: ${r.ok ? "acesso ativo (sem LINKEDIN_CLIENT_ID/SECRET não dá para ver a data de vencimento)" : "acesso recusado"}.`);
  if (r.status === 401) await avisar("Marketing: renovar o acesso do LinkedIn", COMO.linkedin("O acesso do LinkedIn venceu ou foi cancelado. Os posts do LinkedIn estão parados."));
}

async function instagram() {
  const token = process.env.INSTAGRAM_TOKEN;
  if (!token) return console.log("Instagram: sem INSTAGRAM_TOKEN, pulei.");
  const r = await fetch(`https://graph.instagram.com/me?${new URLSearchParams({ fields: "username", access_token: token })}`);
  const json = await r.json().catch(() => ({}));
  if (!r.ok || json.error) {
    console.log("Instagram: acesso recusado.");
    return avisar("Marketing: renovar o acesso do Instagram", COMO.instagram("O acesso do Instagram venceu ou foi cancelado. Os posts do Instagram estão parados."));
  }
  // Pede à Meta para estender o token (vale para tokens com mais de 24 h).
  // Suposição: a Meta devolve o mesmo token com validade nova; se devolver outro, o atual
  // continua valendo até a data dele e a issue acima avisa quando vencer.
  const rr = await fetch(`https://graph.instagram.com/refresh_access_token?${new URLSearchParams({ grant_type: "ig_refresh_token", access_token: token })}`);
  const novo = await rr.json().catch(() => ({}));
  const mesmo = novo.access_token === token;
  console.log(`Instagram: acesso ativo (@${json.username}).${rr.ok ? ` Renovação pedida: ${mesmo ? "mesmo token, validade estendida" : "a Meta emitiu outro token; o atual segue até vencer"}.` : ""}`);
}


await linkedin();
await instagram();
