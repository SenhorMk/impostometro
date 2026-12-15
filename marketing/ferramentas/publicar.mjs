// Publica no LinkedIn e no Instagram os posts da agenda que chegaram na hora.
// Roda no GitHub Actions (.github/workflows/marketing.yml) a cada 30 minutos, só na branch main.
// Estar na main = o Mateus aprovou (ele faz o merge do pull request da semana).
//
// Como evita publicar duas vezes: depois de publicar, cria a tag git
//   marketing/publicado/<pasta>/<rede>
// e, antes de publicar, confere se essa tag já existe.
//
// Segurança: as chaves vêm dos segredos do GitHub (nunca do git) e nunca são impressas.
// Só APIs oficiais: LinkedIn (produto "Share on LinkedIn", escopo w_member_social)
// e Instagram (API do Instagram com login do Instagram, escopo instagram_business_content_publish).
//
// Variáveis de ambiente:
//   LINKEDIN_TOKEN, INSTAGRAM_TOKEN   segredos; sem eles, a rede é pulada com um aviso
//   GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_SHA   preenchidos pelo GitHub Actions
//   MARKETING_PAUSADO=sim             pausa tudo (variável do repositório)
//   SIMULAR=1                         mostra o que faria, sem publicar nada
//   AGORA=2026-12-16T09:00:00-03:00   finge outra hora (só para testar com SIMULAR=1)

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { listarPosts, conferirPost } from "./agenda.mjs";
import { jaPublicado, marcarPublicado, abrirAviso, limpar, COMO } from "./avisos.mjs";
import { descobrirInstagram } from "./instagram-conta.mjs";

const SIMULAR = process.env.SIMULAR === "1";
const AGORA = process.env.AGORA ? new Date(process.env.AGORA) : new Date();
const JANELA_HORAS = 72; // post com mais de 3 dias de atraso não sai sozinho (evita rajada depois de um merge atrasado)
const REPO = process.env.GITHUB_REPOSITORY ?? "SenhorMk/impostometro";
const SHA = process.env.GITHUB_SHA ?? "main";

if (process.env.MARKETING_PAUSADO === "sim") {
  console.log("Marketing pausado (variável MARKETING_PAUSADO=sim). Nada publicado.");
  process.exit(0);
}

// ---------- LinkedIn (perfil pessoal) ----------

// Versão da API do LinkedIn (AAAAMM). Cada versão vale cerca de 1 ano; usamos a de 2 meses atrás.
function versaoLinkedin() {
  if (process.env.LINKEDIN_VERSAO) return process.env.LINKEDIN_VERSAO;
  const d = new Date(AGORA); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 2);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function linkedin(url, opcoes = {}) {
  const r = await fetch(url, {
    ...opcoes,
    headers: {
      Authorization: `Bearer ${process.env.LINKEDIN_TOKEN}`,
      "LinkedIn-Version": versaoLinkedin(),
      "X-Restli-Protocol-Version": "2.0.0",
      ...(opcoes.body && typeof opcoes.body === "string" ? { "Content-Type": "application/json" } : {}),
      ...opcoes.headers,
    },
  });
  if (!r.ok) {
    const erro = new Error(`LinkedIn respondeu HTTP ${r.status} em ${new URL(url).pathname}: ${limpar(await r.text())}`);
    erro.status = r.status;
    throw erro;
  }
  return r;
}

// O LinkedIn usa um formato próprio no texto: alguns caracteres precisam de "\" antes,
// e hashtag vira {hashtag|\#|palavra} para virar link.
export function textoLinkedin(texto) {
  const partes = texto.split(/(#[\p{L}\p{N}_]+)/gu);
  return partes.map((p) => (/^#[\p{L}\p{N}_]+$/u.test(p) ? `{hashtag|\\#|${p.slice(1)}}` : p.replace(/[\\|{}@\[\]()<>#*_~]/g, (c) => `\\${c}`))).join("");
}

async function autorLinkedin() {
  const r = await linkedin("https://api.linkedin.com/v2/userinfo");
  const { sub } = await r.json();
  return `urn:li:person:${sub}`;
}

async function subirArquivoLinkedin(tipo, autor, caminho) {
  // tipo = "documents" (PDF do carrossel) ou "images"
  const ini = await linkedin(`https://api.linkedin.com/rest/${tipo}?action=initializeUpload`, {
    method: "POST",
    body: JSON.stringify({ initializeUploadRequest: { owner: autor } }),
  });
  const { value } = await ini.json();
  await linkedin(value.uploadUrl, { method: "PUT", body: readFileSync(caminho), headers: { "Content-Type": "application/octet-stream" } });
  return value.document ?? value.image;
}

async function esperarDocumentoLinkedin(urn) {
  for (let i = 0; i < 30; i++) {
    const r = await linkedin(`https://api.linkedin.com/rest/documents/${encodeURIComponent(urn)}`);
    const { status } = await r.json();
    if (status === "AVAILABLE") return;
    if (status === "PROCESSING_FAILED") throw new Error("o LinkedIn não conseguiu processar o PDF");
    await esperar(4000);
  }
  throw new Error("o LinkedIn demorou demais para processar o PDF");
}

async function publicarLinkedin(post, r) {
  const autor = await autorLinkedin();
  const corpo = {
    author: autor,
    commentary: textoLinkedin(r.textoLido),
    visibility: "PUBLIC",
    distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };
  if (r.documento) {
    const id = await subirArquivoLinkedin("documents", autor, join(post.dir, r.documento));
    await esperarDocumentoLinkedin(id); // o LinkedIn processa o PDF antes de aceitar no post
    corpo.content = { media: { title: r.tituloDocumento, id } };
  } else if (r.imagem) {
    const id = await subirArquivoLinkedin("images", autor, join(post.dir, r.imagem));
    corpo.content = { media: { id, altText: r.textoAlternativo ?? post.titulo } };
  }
  const resp = await linkedin("https://api.linkedin.com/rest/posts", { method: "POST", body: JSON.stringify(corpo) });
  const urnPost = resp.headers.get("x-restli-id");
  console.log(`  LinkedIn: publicado (${urnPost})`);

  if (r.primeiroComentario && urnPost) {
    await esperar(3000);
    try {
      await linkedin(`https://api.linkedin.com/rest/socialActions/${encodeURIComponent(urnPost)}/comments`, {
        method: "POST",
        body: JSON.stringify({ actor: autor, object: urnPost, message: { text: textoLinkedin(r.primeiroComentario) } }),
      });
      console.log("  LinkedIn: primeiro comentário publicado");
    } catch (e) {
      // O post já saiu; o comentário é secundário. Avisa, mas não falha (senão repetiria o post).
      await abrirAviso(`Marketing: comentário não saiu em ${post.pasta}`, `O post saiu no LinkedIn, mas o primeiro comentário falhou. Cole este comentário à mão no post:\n\n> ${r.primeiroComentario}\n\nErro: ${limpar(e.message)}`);
    }
  }
}

// ---------- Instagram (conta profissional; token de Página do Facebook ou do Instagram) ----------

let contaIg; // { host, id, username, tipo }, descoberta uma vez por rodada

async function instagram(caminho, params = {}, metodo = "POST") {
  contaIg ??= await descobrirInstagram(process.env.INSTAGRAM_TOKEN);
  const corpo = new URLSearchParams({ ...params, access_token: process.env.INSTAGRAM_TOKEN });
  const url = metodo === "GET" ? `${contaIg.host}${caminho}?${corpo}` : `${contaIg.host}${caminho}`;
  const r = await fetch(url, metodo === "GET" ? {} : { method: "POST", body: corpo });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || json.error) {
    const erro = new Error(`Instagram respondeu HTTP ${r.status} em ${caminho}: ${limpar(JSON.stringify(json.error ?? json))}`);
    erro.status = r.status;
    erro.codigo = json.error?.code;
    throw erro;
  }
  return json;
}

// A Meta baixa as imagens por um link público. O repositório é público, então usamos o
// link "raw" do GitHub preso ao commit (não muda depois).
const urlPublica = (post, arquivo) => `https://raw.githubusercontent.com/${REPO}/${SHA}/marketing/agenda/${post.pasta}/${arquivo}`;

async function esperarContainer(id) {
  for (let i = 0; i < 20; i++) {
    const { status_code } = await instagram(`/${id}`, { fields: "status_code" }, "GET");
    if (status_code === "FINISHED") return;
    if (status_code === "ERROR" || status_code === "EXPIRED") throw new Error(`Instagram não processou a mídia (${status_code})`);
    await esperar(3000);
  }
  throw new Error("Instagram demorou demais para processar a mídia");
}

async function publicarInstagram(post, r) {
  contaIg ??= await descobrirInstagram(process.env.INSTAGRAM_TOKEN);
  const conta = contaIg.id;
  let criacao;
  if (r.imagens.length === 1) {
    ({ id: criacao } = await instagram(`/${conta}/media`, { image_url: urlPublica(post, r.imagens[0]), caption: r.textoLido }));
  } else {
    const filhos = [];
    for (const img of r.imagens) {
      const { id } = await instagram(`/${conta}/media`, { image_url: urlPublica(post, img), is_carousel_item: "true" });
      filhos.push(id);
    }
    for (const id of filhos) await esperarContainer(id);
    ({ id: criacao } = await instagram(`/${conta}/media`, { media_type: "CAROUSEL", children: filhos.join(","), caption: r.textoLido }));
  }
  await esperarContainer(criacao);
  const { id } = await instagram(`/${conta}/media_publish`, { creation_id: criacao });
  console.log(`  Instagram: publicado (mídia ${id})`);
}

// ---------- Rodada ----------

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
const PUBLICADORES = { linkedin: publicarLinkedin, instagram: publicarInstagram };
const SEGREDO = { linkedin: "LINKEDIN_TOKEN", instagram: "INSTAGRAM_TOKEN" };


async function rodada() {
  const posts = listarPosts();
  const ruins = new Set(posts.filter((p) => conferirPost(p).length).map((p) => p.pasta));
  let falhas = 0;

  for (const rede of Object.keys(PUBLICADORES)) {
    if (!process.env[SEGREDO[rede]] && !SIMULAR) {
      console.log(`${rede}: sem ${SEGREDO[rede]} nos segredos do GitHub, pulei.`);
      continue;
    }
    if (SIMULAR && process.env[SEGREDO[rede]]) {
      // Na simulação, só confere se a chave funciona (leitura do perfil; nada é publicado).
      try {
        if (rede === "linkedin") console.log(`${rede}: acesso funcionando (${await autorLinkedin()}).`);
        else { const c = await descobrirInstagram(process.env.INSTAGRAM_TOKEN); console.log(`${rede}: acesso funcionando (@${c.username}, token de ${c.tipo}).`); }
      } catch (e) { console.log(`${rede}: a chave não funcionou: ${limpar(e.message)}`); }
    }
    // Só um post por rede a cada rodada: o mais antigo que já chegou na hora.
    const fila = posts
      .filter((p) => p.redes[rede] && !ruins.has(p.pasta))
      .map((p) => ({ p, quando: new Date(p.redes[rede].publicarEm) }))
      .filter(({ quando }) => quando <= AGORA)
      .sort((a, b) => a.quando - b.quando);

    for (const { p, quando } of fila) {
      if (await jaPublicado(p.pasta, rede)) continue;
      const atrasoHoras = (AGORA - quando) / 36e5;
      if (atrasoHoras > JANELA_HORAS) {
        console.log(`${rede}: ${p.pasta} passou da hora há mais de ${JANELA_HORAS} h; não publiquei sozinho. Mude a data no post.json se ainda quiser.`);
        continue;
      }
      console.log(`${rede}: publicando ${p.pasta} (${p.titulo})`);
      if (SIMULAR) { console.log("  (simulação: nada foi enviado)"); break; }
      try {
        await PUBLICADORES[rede](p, p.redes[rede]);
        await marcarPublicado(p.pasta, rede);
      } catch (e) {
        falhas++;
        const tokenVencido = e.status === 401 || e.codigo === 190;
        console.error(`  falhou: ${limpar(e.message)}`);
        await abrirAviso(
          tokenVencido ? `Marketing: renovar o acesso do ${rede === "linkedin" ? "LinkedIn" : "Instagram"}` : `Marketing: falha ao publicar ${p.pasta} no ${rede}`,
          tokenVencido
            ? `${COMO[rede](`O acesso venceu ou foi cancelado, então os posts do ${rede} pararam (nada foi publicado).`)}\n\nDepois de trocar o segredo, a próxima rodada (até 30 minutos) publica o que ficou para trás, desde que tenha menos de 3 dias de atraso.`
            : `O post não saiu. Erro:\n\n\`\`\`\n${limpar(e.message)}\n\`\`\`\n\nA rodada seguinte tenta de novo sozinha. Se repetir, peça para o Claude olhar esta issue.`,
        );
      }
      break;
    }
  }
  if (ruins.size) console.log(`Posts com problema (não publicados): ${[...ruins].join(", ")}. Rode node marketing/ferramentas/verificar.mjs.`);
  if (falhas) process.exit(1);
}

await rodada();
