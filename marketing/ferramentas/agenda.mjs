// Lê a agenda de posts (marketing/agenda/<pasta>/post.json) e confere cada post.
// Usado por publicar.mjs (na hora de publicar) e por verificar.mjs (no pull request).
// Só biblioteca padrão do Node 22: nada para instalar.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const PASTA_MARKETING = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PASTA_AGENDA = join(PASTA_MARKETING, "agenda");

export const REDES = ["linkedin", "instagram"];

// Limites oficiais (conferidos em 14/12/2026):
// - LinkedIn: texto do post até 3.000 caracteres; documento até 100 MB e 300 páginas (PDF, PPT, DOC).
// - Instagram: legenda até 2.200 caracteres, até 30 hashtags, carrossel até 10 imagens, só JPEG.
export const LIMITES = {
  linkedinTexto: 3000,
  linkedinComentario: 1250,
  instagramLegenda: 2200,
  instagramHashtags: 30,
  instagramImagens: 10,
  linkedinDocumentoBytes: 100 * 1024 * 1024,
  imagemBytes: 8 * 1024 * 1024,
};

// Palavras que as regras do projeto proíbem nos textos (AGENTS.md, regras 6 e 3, e a memória de marketing):
// o site não é do governo, não usa a marca Impostômetro, não promete economia nem ameaça com multa.
export const PROIBIDAS = [
  { re: /impost[ôo]metro/i, motivo: "\"Impostômetro\" é marca da ACSP" },
  { re: /\bsite oficial\b|\bcalculadora oficial do governo\b|\bsite do governo\b/i, motivo: "o site não é do governo (dizer que é \"a lógica da calculadora que a Receita publicou\")" },
  { re: /\beconomi[zs]e\b|\beconomia garantida\b|\bgaranti(do|mos)\b/i, motivo: "não prometer economia nem garantia" },
  { re: /\bmulta\b/i, motivo: "não afirmar multa (regra de marketing de 06/12)" },
  { re: /\btoda pessoa f[íi]sica\b|\btodo mundo vai\b/i, motivo: "\"obrigado\" só com a condição junto" },
  { re: /(?<!não é )\babr(a|ir) (sua |uma )?empresa\b|\btire seu cnpj\b/i, motivo: "CNPJ da pessoa física não é abrir empresa; anúncio não oferece tirar CNPJ" },
];

export function listarPosts() {
  if (!existsSync(PASTA_AGENDA)) return [];
  return readdirSync(PASTA_AGENDA)
    .filter((nome) => existsSync(join(PASTA_AGENDA, nome, "post.json")))
    .sort()
    .map(lerPost);
}

export function lerPost(pasta) {
  const dir = join(PASTA_AGENDA, pasta);
  const bruto = JSON.parse(readFileSync(join(dir, "post.json"), "utf8"));
  const post = { pasta, dir, titulo: bruto.titulo, redes: {} };
  for (const rede of REDES) {
    const r = bruto.redes?.[rede];
    if (!r) continue;
    post.redes[rede] = {
      ...r,
      publicarEm: r.publicarEm ?? bruto.publicarEm,
      textoLido: lerTexto(dir, rede === "linkedin" ? r.texto : r.legenda),
    };
  }
  return post;
}

function lerTexto(dir, arquivo) {
  if (!arquivo) return "";
  const caminho = join(dir, arquivo);
  return existsSync(caminho) ? readFileSync(caminho, "utf8").trim() : "";
}

function ehJpeg(caminho) {
  const b = readFileSync(caminho);
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

function ehPdf(caminho) {
  return readFileSync(caminho).subarray(0, 5).toString() === "%PDF-";
}

// Devolve a lista de problemas do post (vazia = tudo certo).
export function conferirPost(post) {
  const erros = [];
  const e = (msg) => erros.push(`${post.pasta}: ${msg}`);
  if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(post.pasta)) e("o nome da pasta deve ser AAAA-MM-DD-assunto (minúsculas, sem acento)");
  if (!post.titulo) e("falta \"titulo\" no post.json");
  if (Object.keys(post.redes).length === 0) e("o post não tem nenhuma rede (linkedin ou instagram)");

  for (const [rede, r] of Object.entries(post.redes)) {
    const quando = new Date(r.publicarEm);
    if (!r.publicarEm || Number.isNaN(quando.getTime())) e(`${rede}: "publicarEm" inválido (use 2026-12-16T08:30:00-03:00)`);
    else if (!/[+-]\d{2}:\d{2}$|Z$/.test(r.publicarEm)) e(`${rede}: "publicarEm" precisa do fuso, por exemplo -03:00`);
    if (!r.textoLido) e(`${rede}: texto vazio ou arquivo de texto não encontrado`);
    for (const p of PROIBIDAS) if (p.re.test(r.textoLido)) e(`${rede}: texto usa palavra proibida (${p.motivo})`);

    if (rede === "linkedin") {
      if (r.textoLido.length > LIMITES.linkedinTexto) e(`linkedin: texto com ${r.textoLido.length} caracteres (máximo ${LIMITES.linkedinTexto})`);
      if (r.documento && r.imagem) e("linkedin: use \"documento\" OU \"imagem\", não os dois");
      if (r.documento) {
        const c = join(post.dir, r.documento);
        if (!existsSync(c)) e(`linkedin: documento ${r.documento} não existe`);
        else {
          if (!ehPdf(c)) e(`linkedin: ${r.documento} não é PDF`);
          if (statSync(c).size > LIMITES.linkedinDocumentoBytes) e(`linkedin: ${r.documento} passa de 100 MB`);
        }
        if (!r.tituloDocumento) e("linkedin: documento precisa de \"tituloDocumento\" (aparece no topo do carrossel)");
      }
      if (r.imagem && !existsSync(join(post.dir, r.imagem))) e(`linkedin: imagem ${r.imagem} não existe`);
      if (r.primeiroComentario && r.primeiroComentario.length > LIMITES.linkedinComentario) e("linkedin: primeiro comentário longo demais");
    }

    if (rede === "instagram") {
      const imagens = r.imagens ?? [];
      if (imagens.length === 0) e("instagram: o Instagram não aceita post só de texto; informe \"imagens\"");
      if (imagens.length > LIMITES.instagramImagens) e(`instagram: ${imagens.length} imagens (máximo ${LIMITES.instagramImagens})`);
      for (const img of imagens) {
        const c = join(post.dir, img);
        if (!existsSync(c)) { e(`instagram: imagem ${img} não existe`); continue; }
        if (!ehJpeg(c)) e(`instagram: ${img} não é JPEG (a API do Instagram só aceita JPEG)`);
        if (statSync(c).size > LIMITES.imagemBytes) e(`instagram: ${img} passa de 8 MB`);
      }
      if (r.textoLido.length > LIMITES.instagramLegenda) e(`instagram: legenda com ${r.textoLido.length} caracteres (máximo ${LIMITES.instagramLegenda})`);
      const tags = r.textoLido.match(/#[\p{L}\p{N}_]+/gu) ?? [];
      if (tags.length > LIMITES.instagramHashtags) e(`instagram: ${tags.length} hashtags (máximo ${LIMITES.instagramHashtags})`);
    }
  }
  return erros;
}
