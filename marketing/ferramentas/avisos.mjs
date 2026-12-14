// Conversa com o GitHub: tags de "já publicado", issues de aviso e textos de "como renovar".
// Usado por publicar.mjs e verificar-acessos.mjs. Só biblioteca padrão do Node 22.

const REPO = process.env.GITHUB_REPOSITORY ?? "SenhorMk/impostometro";
const SHA = process.env.GITHUB_SHA ?? "main";
const SIMULAR = process.env.SIMULAR === "1";

async function github(caminho, opcoes = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${caminho}`, {
    ...opcoes,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  return r;
}

const nomeTag = (pasta, rede) => `marketing/publicado/${pasta}/${rede}`;

export async function jaPublicado(pasta, rede) {
  if (!process.env.GITHUB_TOKEN) return false;
  const r = await github(`/git/ref/tags/${nomeTag(pasta, rede)}`);
  if (r.status === 404) return false;
  if (!r.ok) throw new Error(`não consegui conferir a tag (HTTP ${r.status}); parei para não publicar em dobro`);
  return true;
}

export async function marcarPublicado(pasta, rede) {
  if (!process.env.GITHUB_TOKEN) return;
  const r = await github(`/git/refs`, { method: "POST", body: JSON.stringify({ ref: `refs/tags/${nomeTag(pasta, rede)}`, sha: SHA }) });
  if (!r.ok && r.status !== 422) throw new Error(`publicado, mas não consegui criar a tag (HTTP ${r.status}). Crie à mão para não repetir: ${nomeTag(pasta, rede)}`);
}

export async function abrirAviso(titulo, corpo) {
  if (!process.env.GITHUB_TOKEN || SIMULAR) { console.log(`[aviso] ${titulo}\n${corpo}`); return; }
  const busca = await github(`/issues?state=open&labels=marketing&per_page=100`);
  const abertas = busca.ok ? await busca.json() : [];
  if (abertas.some((i) => i.title === titulo)) return;
  await github(`/issues`, { method: "POST", body: JSON.stringify({ title: titulo, body: corpo, labels: ["marketing"], assignees: [REPO.split("/")[0]] }) });
}

// Tira qualquer coisa parecida com chave antes de mostrar um erro.
export function limpar(texto) {
  let t = String(texto);
  for (const s of [process.env.LINKEDIN_TOKEN, process.env.INSTAGRAM_TOKEN, process.env.GITHUB_TOKEN, process.env.LINKEDIN_CLIENT_SECRET]) if (s) t = t.split(s).join("***");
  return t.replace(/access_token=[^&\s"]+/g, "access_token=***").slice(0, 1500);
}

export const COMO = {
  linkedin: (motivo) => `${motivo}\n\n**Como renovar (2 minutos):**\n1. Abra https://www.linkedin.com/developers/tools/oauth/token-generator (entre com a sua conta do LinkedIn).\n2. Em **Select an app**, escolha **Calcula Reforma Publicador**.\n3. Marque **openid**, **profile** e **w_member_social** e clique em **Request access token**.\n4. Na janela do LinkedIn, clique em **Allow** (Permitir).\n5. Clique em **Copy access token**.\n6. No GitHub: https://github.com/SenhorMk/impostometro/settings/secrets/actions → na linha **LINKEDIN_TOKEN**, clique no lápis → cole no campo **Value** → **Update secret**.\n\nPronto. Pode fechar esta issue.`,
  instagram: (motivo) => `${motivo}\n\n**Como renovar (2 minutos):**\n1. Abra https://developers.facebook.com/apps e clique no app **Calcula Reforma Publicador**.\n2. No menu da esquerda: **Instagram** → **API setup with Instagram business login**.\n3. Na seção **1. Generate access tokens**, clique em **Generate token** ao lado da conta do Instagram, entre no Instagram se pedir e confirme.\n4. Marque **I understand** e clique em **Copy**.\n5. No GitHub: https://github.com/SenhorMk/impostometro/settings/secrets/actions → na linha **INSTAGRAM_TOKEN**, clique no lápis → cole no campo **Value** → **Update secret**.\n\nPronto. Pode fechar esta issue.`,
};
