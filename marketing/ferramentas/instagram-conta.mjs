// Descobre qual conta do Instagram o token publica e por qual endereço da Meta.
// Aceita os dois tipos de token que o painel da Meta dá hoje (dezembro de 2026):
//  1. Token de PÁGINA do Facebook ("Configuração da API com login do Facebook"):
//     a conta do Instagram da marca fica ligada a uma Página; endereço graph.facebook.com.
//     Token de página tirado de um token de usuário de longa duração não vence.
//  2. Token do Instagram ("API com login do Instagram"): endereço graph.instagram.com, vale 60 dias.
// Também aceita token de USUÁRIO do Facebook (procura a primeira Página com Instagram ligado).
// Versão da API: sem versão usa a padrão do app; dá para fixar com INSTAGRAM_VERSAO (ex.: v23.0).

const versao = process.env.INSTAGRAM_VERSAO ? `/${process.env.INSTAGRAM_VERSAO}` : "";
export const HOST_FACEBOOK = `https://graph.facebook.com${versao}`;
export const HOST_INSTAGRAM = `https://graph.instagram.com${versao}`;

async function pegar(host, caminho, params, token) {
  const r = await fetch(`${host}${caminho}?${new URLSearchParams({ ...params, access_token: token })}`);
  const json = await r.json().catch(() => ({}));
  return { ok: r.ok && !json.error, json, status: r.status };
}

export async function descobrirInstagram(token) {
  const campos = "instagram_business_account{id,username}";
  // 1. Token de página: /me é a própria Página.
  const pagina = await pegar(HOST_FACEBOOK, "/me", { fields: `name,${campos}` }, token);
  if (pagina.ok && pagina.json.instagram_business_account) {
    const c = pagina.json.instagram_business_account;
    return { host: HOST_FACEBOOK, id: c.id, username: c.username, tipo: `página do Facebook "${pagina.json.name}"` };
  }
  // 2. Token de usuário do Facebook: procura nas Páginas que a pessoa administra.
  if (pagina.ok) {
    const paginas = await pegar(HOST_FACEBOOK, "/me/accounts", { fields: `name,${campos}` }, token);
    const comIg = paginas.ok ? (paginas.json.data ?? []).find((p) => p.instagram_business_account) : null;
    if (comIg) {
      const c = comIg.instagram_business_account;
      return { host: HOST_FACEBOOK, id: c.id, username: c.username, tipo: "usuário do Facebook (vence em 60 dias; prefira o token da Página)" };
    }
  }
  // 3. Token do Instagram.
  const ig = await pegar(HOST_INSTAGRAM, "/me", { fields: "user_id,username" }, token);
  if (ig.ok) return { host: HOST_INSTAGRAM, id: ig.json.user_id, username: ig.json.username, tipo: "Instagram (vence em 60 dias)" };

  const erro = new Error(
    pagina.ok
      ? "o token funciona, mas não achei uma conta do Instagram profissional ligada à Página do Facebook"
      : `a Meta recusou o token (${(pagina.json.error ?? ig.json.error)?.message ?? `HTTP ${pagina.status}`})`,
  );
  erro.status = pagina.ok ? 400 : 401;
  erro.codigo = (pagina.json.error ?? ig.json.error)?.code;
  throw erro;
}
