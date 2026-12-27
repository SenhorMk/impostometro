/**
 * Data em que a cobrança da CBS, do IBS (alíquotas novas) e do Imposto Seletivo começa.
 *
 * Era 1º/1/2027 (IS: 2/2/2027). Em 21/12/2026 o ministro Dias Toffoli (STF, ADIs 8.053 e 8.071)
 * homologou acordo entre a União, o Comitê Gestor do IBS e entidades empresariais que adia o início
 * para 1º/3/2027, "em caráter excepcional e improrrogável". Em janeiro e fevereiro de 2027 continuam
 * os tributos de 31/12/2026 (PIS/Cofins, IPI, IOF-Seguros, ICMS, ISS).
 * Suposição: a decisão vale enquanto o plenário presencial do STF não julgar (pedido de destaque do
 * ministro Flávio Dino em 21/12/2026, sem data). Se o plenário derrubar o acordo, volte para "2027-01-01".
 *
 * Fica num lugar só: telas, exemplos, conciliação e Imposto Seletivo leem daqui.
 */
export const INICIO_COBRANCA = "2027-03-01";

/** Como escrever a data num texto corrido. */
export const INICIO_COBRANCA_TEXTO = "1º de março de 2027";

/** Frase curta para avisos e perguntas frequentes. */
export const AVISO_ADIAMENTO =
  "Por decisão do STF de 21/12/2026, a cobrança da CBS, do IBS e do Imposto Seletivo começa em 1º/3/2027. Em janeiro e fevereiro de 2027 continuam PIS, Cofins, IPI, ICMS e ISS. O caso ainda vai ao plenário do STF.";
