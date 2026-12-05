/**
 * T54 · E-mail de confirmação da lista de espera (confirmação dupla) e envio pelo Resend.
 * Testado em email-lista-espera.test.ts. Prévia: `node scripts/email/previa-confirmacao.ts` gera o HTML.
 *
 * Por que o HTML é "antigo" (tabelas e estilo dentro de cada tag):
 * - Gmail apaga <style> em vários casos e não mostra SVG: logo em PNG, estilos inline.
 * - Outlook no Windows desenha e-mail com o motor do Word: sem flexbox, sem max-width, sem
 *   border-radius em <a>. Por isso: tabelas de largura fixa dentro de comentários [if mso] e o botão
 *   em VML (v:roundrect) só para o Outlook; os outros veem um <a> comum com padding.
 * - Celular: uma coluna de até 560 px que encolhe (width:100%); fontes de 16 px ou mais; botão grande.
 * - Modo escuro: o e-mail declara só o tema claro; quem força o escuro (Gmail app) inverte as cores e
 *   o contraste continua bom, porque o desenho é preto no papel claro.
 * Cores e fontes vêm do site (globals.css): papel #faf9f5, fundo #f1eee6, tinta #141414, suave #57554f,
 * borda #d9d5ca, marca-texto #fbe88a. Fonte do título: Georgia (a Newsreader do site não existe no e-mail).
 *
 * Nada aqui escreve log com o e-mail, o link ou a chave.
 */

export const REMETENTE_PADRAO = "Calcula Reforma <nao-responda@mkautobots.site>";
export const URL_RESEND = "https://api.resend.com/emails";

const COR = {
  fundo: "#f1eee6",
  papel: "#faf9f5",
  tinta: "#141414",
  suave: "#57554f",
  borda: "#d9d5ca",
  marcatexto: "#fbe88a",
  marca: "#1f6b47",
} as const;

const FONTE_TEXTO = "'IBM Plex Sans', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONTE_TITULO = "Georgia, 'Times New Roman', serif";

/** Escapa texto para HTML (os links já são URLs montadas pelo servidor, mas não custa nada). */
function esc(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export type DadosEmailConfirmacao = {
  linkConfirmar: string;
  linkSair: string;
  /** endereço do site (para o logo e o link da política) */
  site: URL;
  validadeHoras: number;
};

export type EmailMontado = { assunto: string; html: string; texto: string };

/** Monta assunto, HTML e texto puro do e-mail de confirmação. Função pura (sem rede). */
export function montarEmailConfirmacao(d: DadosEmailConfirmacao): EmailMontado {
  const confirmar = esc(d.linkConfirmar);
  const sair = esc(d.linkSair);
  const logo = esc(new URL("/marca/calcula-reforma-mkautobots-email.png", d.site).href);
  const politica = esc(new URL("/privacidade#lista-espera", d.site).href);
  const inicio = esc(new URL("/", d.site).href);
  const horas = d.validadeHoras;
  const assunto = "Confirme seu e-mail para entrar na lista do Calcula Reforma";
  const preheader = `Falta um clique: confirme em até ${horas} horas e avisamos quando a assinatura abrir.`;

  const p = (conteudo: string, extra = "") =>
    `<p style="margin:0 0 16px 0;font-family:${FONTE_TEXTO};font-size:16px;line-height:24px;color:${COR.tinta};${extra}">${conteudo}</p>`;
  const item = (texto: string) => `<tr>
                      <td valign="top" width="22" style="padding:0 0 10px 0;font-family:${FONTE_TEXTO};font-size:16px;line-height:24px;color:${COR.marca};font-weight:700;">&#10003;</td>
                      <td valign="top" style="padding:0 0 10px 0;font-family:${FONTE_TEXTO};font-size:15px;line-height:23px;color:${COR.tinta};">${texto}</td>
                    </tr>`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(assunto)}</title>
<!--[if mso]>
<noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
<style>table,td,p,a,span{font-family:Segoe UI,Arial,sans-serif !important;}</style>
<![endif]-->
<style>
  :root { color-scheme: light; supported-color-schemes: light; }
  body { margin:0; padding:0; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  a { color:${COR.tinta}; }
  @media (max-width:600px) {
    .cartao { padding:28px 22px !important; }
    .titulo { font-size:28px !important; line-height:34px !important; }
    .botao { width:100% !important; }
    .botao a { display:block !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${COR.fundo};">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${COR.fundo};">${esc(preheader)}${"&#8199;&#65279;&#847; ".repeat(40)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COR.fundo};">
    <tr>
      <td align="center" style="padding:28px 12px;">
        <!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;margin:0 auto;">
          <tr>
            <td class="cartao" style="background-color:${COR.papel};border:1px solid ${COR.borda};border-top:4px solid ${COR.tinta};border-radius:6px;padding:36px 40px;">
              <a href="${inicio}" target="_blank" style="text-decoration:none;"><img src="${logo}" width="200" alt="Calcula Reforma by mkautobots" style="display:block;width:200px;max-width:70%;height:auto;border:0;outline:none;text-decoration:none;margin:0 0 28px 0;font-family:${FONTE_TITULO};font-size:22px;color:${COR.tinta};"></a>
              <p style="margin:0 0 10px 0;font-family:${FONTE_TEXTO};font-size:13px;line-height:18px;letter-spacing:1.5px;text-transform:uppercase;color:${COR.suave};font-weight:600;">Lista de espera</p>
              <h1 class="titulo" style="margin:0 0 18px 0;font-family:${FONTE_TITULO};font-size:32px;line-height:38px;font-weight:700;color:${COR.tinta};">Falta <span style="background-color:${COR.marcatexto};padding:0 4px;">um clique</span> para você entrar na lista</h1>
              ${p("Alguém (esperamos que você) pediu para receber o aviso de quando a assinatura do Calcula Reforma abrir. Para ter certeza de que este e-mail é seu, confirme no botão abaixo.")}
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="botao" style="margin:8px 0 22px 0;">
                <tr>
                  <td align="center" bgcolor="${COR.tinta}" style="border-radius:6px;background-color:${COR.tinta};">
                    <!--[if mso]>
                    <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${confirmar}" style="height:52px;v-text-anchor:middle;width:280px;" arcsize="12%" stroke="f" fillcolor="${COR.tinta}">
                      <w:anchorlock/>
                      <center style="color:${COR.papel};font-family:Segoe UI,Arial,sans-serif;font-size:17px;font-weight:bold;">Confirmar meu e-mail</center>
                    </v:roundrect>
                    <![endif]-->
                    <!--[if !mso]><!-- -->
                    <a href="${confirmar}" target="_blank" style="display:inline-block;padding:15px 32px;font-family:${FONTE_TEXTO};font-size:17px;line-height:22px;font-weight:700;color:${COR.papel};text-decoration:none;border-radius:6px;background-color:${COR.tinta};mso-hide:all;">Confirmar meu e-mail</a>
                    <!--<![endif]-->
                  </td>
                </tr>
              </table>
              ${p(`O link vale <strong>${horas} horas</strong>. Ao abrir, a página pede mais um clique para confirmar (assim, o antivírus do seu e-mail não confirma por você).`, `font-size:15px;line-height:23px;color:${COR.suave};`)}
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px 0;border-top:1px solid ${COR.borda};">
                <tr><td style="padding:20px 0 8px 0;font-family:${FONTE_TEXTO};font-size:15px;line-height:22px;font-weight:700;color:${COR.tinta};">O que você está aceitando</td></tr>
                <tr>
                  <td>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    ${item("<strong>Um único e-mail</strong>, avisando quando a assinatura abrir. Nada de propaganda toda semana.")}
                    ${item("Guardamos <strong>só este e-mail</strong>, por até 6 meses. Depois, ele é apagado sozinho.")}
                    ${item("Você pode <strong>sair quando quiser</strong>, sem criar conta.")}
                    </table>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 6px 0;font-family:${FONTE_TEXTO};font-size:13px;line-height:20px;color:${COR.suave};">O botão não funciona? Copie e cole este endereço no navegador:</p>
              <p style="margin:0 0 22px 0;font-family:${FONTE_TEXTO};font-size:13px;line-height:20px;word-break:break-all;"><a href="${confirmar}" target="_blank" style="color:${COR.marca};text-decoration:underline;">${confirmar}</a></p>
              <p style="margin:0;padding:14px 16px;background-color:${COR.fundo};border-radius:6px;font-family:${FONTE_TEXTO};font-size:14px;line-height:21px;color:${COR.tinta};"><strong>Não foi você?</strong> Pode ignorar este e-mail. Sem a confirmação, o endereço é apagado em ${horas} horas e você não recebe mais nada. Se preferir apagar agora, <a href="${sair}" target="_blank" style="color:${COR.tinta};text-decoration:underline;">clique aqui para sair da lista</a>.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 8px 0 8px;font-family:${FONTE_TEXTO};font-size:12px;line-height:19px;color:${COR.suave};text-align:center;">
              Calcula Reforma by mkautobots &middot; calculadora da CBS e do IBS de 2027 feita com o código aberto da Receita Federal (licença MIT).<br>
              <strong>Site independente: não é da Receita Federal nem do governo.</strong><br>
              <a href="${politica}" target="_blank" style="color:${COR.suave};text-decoration:underline;">Como usamos este e-mail</a> &middot; <a href="${sair}" target="_blank" style="color:${COR.suave};text-decoration:underline;">Sair da lista</a><br>
              E-mail automático: respostas a ele não são lidas.
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

  const texto = `Calcula Reforma by mkautobots - lista de espera

Falta um clique para você entrar na lista.

Alguém (esperamos que você) pediu para receber o aviso de quando a assinatura do Calcula Reforma abrir. Para confirmar que este e-mail é seu, abra o link abaixo e clique em "Confirmar meu e-mail" (vale ${horas} horas):

${d.linkConfirmar}

O que você está aceitando:
- Um único e-mail, avisando quando a assinatura abrir.
- Guardamos só este e-mail, por até 6 meses. Depois, ele é apagado sozinho.
- Você pode sair quando quiser, sem criar conta.

Não foi você? Pode ignorar. Sem a confirmação, o endereço é apagado em ${horas} horas.
Para apagar agora: ${d.linkSair}

Como usamos este e-mail: ${new URL("/privacidade#lista-espera", d.site).href}
Site independente: não é da Receita Federal nem do governo. E-mail automático: respostas não são lidas.
`;

  return { assunto, html, texto };
}

/**
 * Manda pelo Resend (API HTTP, sem biblioteca). true = o Resend aceitou (status 2xx).
 * Idempotency-Key: se a mesma chamada for repetida em 24 horas, o Resend não manda de novo.
 */
export async function enviarPeloResend(
  chave: string,
  mensagem: { para: string; assunto: string; html: string; texto: string; idempotencia: string; de?: string },
  opcoes: { fetch?: typeof fetch; tempoMs?: number } = {},
): Promise<boolean> {
  try {
    const r = await (opcoes.fetch ?? fetch)(URL_RESEND, {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json", "Idempotency-Key": mensagem.idempotencia },
      body: JSON.stringify({
        from: mensagem.de || REMETENTE_PADRAO,
        to: [mensagem.para],
        subject: mensagem.assunto,
        html: mensagem.html,
        text: mensagem.texto,
        tags: [{ name: "tipo", value: "lista_espera_confirmacao" }],
      }),
      signal: AbortSignal.timeout(opcoes.tempoMs ?? 8000),
    });
    if (!r.ok) console.warn(`[lista-espera] Resend recusou o envio (status ${r.status})`);
    return r.ok;
  } catch {
    console.warn("[lista-espera] Resend fora do ar ou demorou demais");
    return false;
  }
}
