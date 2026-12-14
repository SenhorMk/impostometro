/**
 * T73: busca "o que você vende?" mais tolerante (relatório de saúde de 14/12/2026).
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarAtividades, pareceCnae, singular, umaLetraDeDiferenca } from "./busca.ts";
import { buscarCodigos, buscarCodigosParecidos } from "./codigos.ts";
import { termoParaRegistro } from "./registro-buscas.ts";

test("singular e plural se acham", () => {
  assert.equal(singular("servicos"), "servico");
  assert.equal(singular("lencois"), "lencol");
  assert.equal(singular("acoes"), "acao");
  assert.equal(singular("bar"), "bar");
  assert.ok(buscarAtividades("lençóis").some((a) => a.id === "roupa-de-cama"));
  assert.ok(buscarAtividades("lençol").some((a) => a.id === "roupa-de-cama"));
  assert.ok(buscarAtividades("serviços administrativos").some((a) => a.id === "servicos-administrativos"));
});

test("as buscas sem resultado mais comuns agora acham uma atividade", () => {
  const esperado: Record<string, string> = {
    representante: "representante-comercial",
    "consultoria adm": "consultoria-empresarial",
    "educação física": "academia",
    musculação: "academia",
    aulas: "aulas-cursos-livres",
    almoço: "restaurante",
    hardware: "informatica",
    web: "software-encomenda",
  };
  for (const [consulta, id] of Object.entries(esperado)) {
    assert.ok(buscarAtividades(consulta).some((a) => a.id === id), `${consulta} -> ${id}`);
  }
});

test("erro de digitação de uma letra é corrigido", () => {
  assert.equal(umaLetraDeDiferenca("servilo", "servico"), true);
  assert.equal(umaLetraDeDiferenca("represetante", "representante"), true);
  assert.equal(umaLetraDeDiferenca("pizza", "pasta"), false);
  assert.ok(buscarAtividades("represetante").some((a) => a.id === "representante-comercial"));
  assert.ok(buscarCodigos("engenhria").length > 0);
});

test("parecidos: ignora a palavra que atrapalha e marca para conferir", () => {
  assert.deepEqual(buscarCodigos("engenharia elétrica"), []);
  const parecidos = buscarCodigosParecidos("engenharia elétrica");
  assert.ok(parecidos.length > 0);
  assert.ok(parecidos.every((c) => c.parecido === true && /engenharia/i.test(c.descricao)));
  // uma palavra sozinha não é ampliada
  assert.deepEqual(buscarCodigosParecidos("xyzabc"), []);
});

test("código CNAE é reconhecido para a tela explicar", () => {
  assert.equal(pareceCnae("8211300"), true);
  assert.equal(pareceCnae("8211-3/00"), true);
  assert.equal(pareceCnae("61091000"), false);
  assert.equal(pareceCnae("roupas"), false);
});

test("registro de busca continua sem contato nem documento", () => {
  assert.equal(termoParaRegistro("consultoria adm"), "consultoria adm");
  assert.equal(termoParaRegistro("fulano@exemplo.com"), null);
});
