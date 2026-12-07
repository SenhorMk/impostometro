"use client";

/**
 * "Preencher pela foto da nota" (T60). Lê a foto de um DANFE (NF-e) ou cupom de NFC-e AQUI no
 * aparelho e mostra o que achou para a pessoa CONFERIR. Só depois de marcar "conferi" o produto
 * e o valor vão para os campos da simulação, e o cálculo continua sendo feito pelo botão de
 * sempre. Nada é calculado a partir da foto direto: um dígito lido errado não vira imposto.
 */
import Link from "next/link";
import { useId, useRef, useState } from "react";
import type { Classificacao, CodigoOficial } from "@/lib/codigos";
import type { LeituraNota } from "@/lib/leitura-nota";
import type { Progresso } from "@/lib/leitura-nota-navegador";
import { emReais } from "@/lib/formato";

export type Preenchimento = { oficial: CodigoOficial | null; valor: string | null; uf: string | null };

type NcmConferido = { descricao: string; especiais: Classificacao[] } | null;

const ETAPAS: Record<Progresso["etapa"], string> = {
  preparando: "Abrindo a foto",
  codigos: "Procurando o código de barras e o QR code",
  carregando: "Preparando a leitura (só na primeira vez demora mais)",
  lendo: "Lendo o texto da nota",
};

function formatarDocumento(d: string): string {
  if (/^0{3}\d{11}$/.test(d)) return d.slice(3).replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4"); // CPF
  return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
}

function centavosParaCampo(c: number): string {
  return (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function LerFotoNota({ aoPreencher }: { aoPreencher: (p: Preenchimento) => void }) {
  const [aberto, setAberto] = useState(false);
  const [progresso, setProgresso] = useState<Progresso | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [leitura, setLeitura] = useState<(LeituraNota & { textoLido: string }) | null>(null);
  const [conferidos, setConferidos] = useState<Record<string, NcmConferido>>({});
  const [itemEscolhido, setItemEscolhido] = useState<number | null>(null);
  const [valor, setValor] = useState("");
  const [usarUf, setUsarUf] = useState(true);
  const [conferi, setConferi] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const idAviso = useId();

  function limpar() {
    setLeitura(null);
    setConferidos({});
    setItemEscolhido(null);
    setValor("");
    setConferi(false);
    setErro(null);
  }

  async function aoEscolherArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // a mesma foto pode ser escolhida de novo
    if (!arquivo) return;
    limpar();
    if (!arquivo.type.startsWith("image/")) {
      setErro("Escolha uma foto (JPG, PNG ou HEIC convertido). PDF e XML não são lidos aqui: o XML vai na Importação.");
      return;
    }
    if (arquivo.size > 25 * 1024 * 1024) {
      setErro("Foto grande demais (mais de 25 MB). Tire outra com a câmera normal do celular.");
      return;
    }
    try {
      const { lerFotoDaNota } = await import("@/lib/leitura-nota-navegador");
      const lida = await lerFotoDaNota(arquivo, setProgresso);
      setLeitura(lida);
      // confere os NCMs achados na tabela oficial (só o código vai para o servidor)
      const ncms = [...new Set(lida.itens.map((i) => i.ncm))];
      let tabela: Record<string, NcmConferido> = {};
      if (ncms.length > 0) {
        const r = await fetch(`/api/codigos?codigos=${ncms.join(",")}`);
        if (r.ok) tabela = await r.json();
        setConferidos(tabela);
      }
      const primeiroValido = lida.itens.findIndex((i) => tabela[i.ncm]);
      setItemEscolhido(primeiroValido >= 0 ? primeiroValido : null);
      const item = primeiroValido >= 0 ? lida.itens[primeiroValido] : null;
      const sugestao = item?.valorCentavos ?? (lida.itens.length <= 1 ? lida.valorTotalCentavos : null);
      setValor(sugestao !== null && sugestao !== undefined ? centavosParaCampo(sugestao) : "");
    } catch {
      setErro("Não conseguimos ler esta foto neste aparelho. Tente outra foto ou preencha os campos à mão.");
    } finally {
      setProgresso(null);
    }
  }

  function escolherItem(i: number) {
    setItemEscolhido(i);
    setConferi(false);
    const c = leitura?.itens[i]?.valorCentavos;
    setValor(c !== null && c !== undefined ? centavosParaCampo(c) : "");
  }

  function usar() {
    if (!leitura) return;
    const item = itemEscolhido !== null ? leitura.itens[itemEscolhido] : null;
    const tabela = item ? conferidos[item.ncm] : null;
    aoPreencher({
      oficial: item && tabela ? { tipo: "ncm", codigo: item.ncm, descricao: tabela.descricao, especiais: tabela.especiais } : null,
      valor: valor.trim() || null,
      uf: usarUf && leitura.chave ? leitura.chave.uf : null,
    });
    setAberto(false);
    limpar();
  }

  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-marca-700 underline">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 7h3l2-3h6l2 3h3v13H4z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
        Tem a nota em mãos? Preencha pela foto
      </button>
    );
  }

  const chave = leitura?.chave ?? null;
  const nadaAchado = leitura && !chave && leitura.valorTotalCentavos === null && leitura.itens.length === 0;
  const temAlgoParaUsar = leitura && (itemEscolhido !== null || valor.trim() !== "" || chave);

  return (
    <section aria-label="Preencher pela foto da nota" className="mb-4 rounded-2xl border border-borda bg-white p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-tinta">Preencher pela foto da nota</h3>
        <button type="button" onClick={() => { setAberto(false); limpar(); }} className="text-xs text-suave underline">
          Fechar
        </button>
      </div>
      <p className="mt-1 text-suave">
        Tire uma foto do DANFE (NF-e) ou do cupom da NFC-e, reta e com boa luz. A foto é lida <strong>aqui no seu aparelho</strong> e
        não é enviada nem guardada. Depois você confere o que lemos antes de calcular.
      </p>
      <p className="mt-1 text-xs text-suave">
        Dica: no DANFE (folha A4), para achar o produto (NCM), fotografe de perto o quadro &quot;Dados do produto&quot;. Cupom de mercado
        não traz NCM: dele lemos o valor e o estado.{" "}
        <Link href="/ajuda#foto" className="underline hover:text-tinta">Passo a passo com as telas</Link>
      </p>

      <input ref={entrada} type="file" accept="image/*" className="sr-only" onChange={aoEscolherArquivo} aria-describedby={idAviso} tabIndex={-1} />
      {!progresso && (
        <button type="button" onClick={() => entrada.current?.click()} className="botao-secundario mt-3 w-full py-2.5">
          {leitura || erro ? "Escolher outra foto" : "Tirar ou escolher a foto"}
        </button>
      )}
      <p id={idAviso} className="sr-only">A foto fica só no seu aparelho.</p>

      {progresso && (
        <div className="mt-3" role="status" aria-live="polite">
          <p className="text-tinta">{ETAPAS[progresso.etapa]}… {progresso.percentual}%</p>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-marca-50">
            <div className="h-full bg-marca-600 transition-all" style={{ width: `${progresso.percentual}%` }} />
          </div>
        </div>
      )}

      {erro && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-red-800">
          {erro}
        </p>
      )}

      {nadaAchado && (
        <div role="alert" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
          <p>Não conseguimos ler nada útil nesta foto. Dicas: sem dobra, sem sombra e sem tremer; no DANFE, chegue perto do quadro dos produtos. Você também pode preencher os campos à mão.</p>
          <TextoLido texto={leitura.textoLido} />
        </div>
      )}

      {leitura && !nadaAchado && (
        <div className="mt-4 space-y-4" aria-live="polite">
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
            <strong>Confira cada campo com a nota.</strong> Leitura de foto pode errar um número. Nada é calculado até você conferir e
            clicar em calcular.
          </p>

          {/* A nota (pela chave de acesso) */}
          <div>
            <p className="rotulo">A nota</p>
            {chave ? (
              <div className="rounded-xl border border-borda p-3">
                <p className="text-tinta">
                  {chave.modelo} nº {chave.numero}, série {chave.serie}, de {chave.mes.slice(5)}/{chave.mes.slice(0, 4)}
                </p>
                <p className="text-suave">
                  Emitida por {formatarDocumento(chave.documentoEmitente)} em {chave.uf}
                </p>
                <p className="mt-1 text-xs text-suave">Chave de acesso conferida pelo dígito verificador. A chave não traz produtos nem valores.</p>
                <label className="mt-2 flex items-center gap-2 text-tinta">
                  <input type="checkbox" checked={usarUf} onChange={(e) => setUsarUf(e.target.checked)} />
                  Usar o estado {chave.uf} na simulação (confira a cidade depois)
                </label>
              </div>
            ) : (
              <p className="text-suave">Não achamos a chave de acesso (44 números) na foto. Tudo bem: ela só identifica a nota.</p>
            )}
          </div>

          {/* Produto */}
          <fieldset className="min-w-0">
            <legend className="rotulo">Qual produto simular?</legend>
            {leitura.itens.length === 0 ? (
              <p className="text-suave">
                Não achamos linhas de produto com NCM. No cupom da NFC-e o NCM não aparece: escolha o que você vende na busca depois.
              </p>
            ) : (
              <ul className="space-y-2">
                {leitura.itens.map((item, i) => {
                  const tabela = conferidos[item.ncm];
                  return (
                    <li key={`${item.ncm}-${i}`}>
                      <label className={`flex gap-2 rounded-xl border p-3 ${itemEscolhido === i ? "border-marca-600 bg-marca-50" : "border-borda"} ${tabela ? "cursor-pointer" : "opacity-70"}`}>
                        <input type="radio" name="item-foto" disabled={!tabela} checked={itemEscolhido === i} onChange={() => escolherItem(i)} className="mt-1" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-tinta">
                            NCM {item.ncm}
                            {item.valorCentavos !== null && <span className="font-normal text-suave"> · {emReais(item.valorCentavos / 100)}</span>}
                          </span>
                          {tabela ? (
                            <span className="block text-suave line-clamp-2">{tabela.descricao}</span>
                          ) : (
                            <span className="block text-red-700">Este NCM não existe na tabela oficial: deve ter sido lido errado. Confira na nota.</span>
                          )}
                          <span className="mt-1 block break-all font-mono text-xs text-suave line-clamp-2" title={item.linha}>
                            Linha lida: {item.linha}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>

          {/* Valor */}
          <div>
            <label htmlFor="valor-foto" className="rotulo">
              Valor a simular
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave">R$</span>
              <input id="valor-foto" inputMode="decimal" className="campo pl-10" value={valor} onChange={(e) => { setValor(e.target.value); setConferi(false); }} />
            </div>
            <p className="mt-1 text-xs text-suave">
              {itemEscolhido !== null && leitura.itens[itemEscolhido]?.valorCentavos !== null
                ? "Valor total do produto escolhido, lido da linha da nota."
                : leitura.valorTotalCentavos !== null
                  ? `Valor total da nota lido ${leitura.origemValor === "qrcode" ? "do QR code" : "da foto"}: ${emReais(leitura.valorTotalCentavos / 100)}.`
                  : "Não achamos o valor: digite o valor do produto."}
              {leitura.origemValor === "texto" && leitura.vezesValor === 1 && (
                <strong className="font-semibold text-tinta"> Lido em um só lugar da nota: confira número por número, a foto pode trocar um dígito.</strong>
              )}
              {leitura.origemValor === "texto" && leitura.vezesValor >= 2 && ` O mesmo valor aparece em ${leitura.vezesValor} lugares da nota.`}
              {leitura.itens.length > 1 && " A nota tem mais de um produto: a simulação é de um produto por vez."}
            </p>
          </div>

          <TextoLido texto={leitura.textoLido} />

          <label className="flex items-start gap-2 text-tinta">
            <input type="checkbox" checked={conferi} onChange={(e) => setConferi(e.target.checked)} className="mt-1" />
            Conferi o produto e o valor com a nota.
          </label>
          <button type="button" disabled={!conferi || !temAlgoParaUsar} onClick={usar} className="botao-primario w-full py-2.5 disabled:opacity-50">
            Usar na simulação
          </button>
        </div>
      )}
    </section>
  );
}

/** Transparência: o texto bruto que o OCR tirou da foto (fica só na tela, não é enviado). */
function TextoLido({ texto }: { texto: string }) {
  return (
    <details className="mt-2 text-xs text-suave">
      <summary className="cursor-pointer">Ver o texto que lemos da foto</summary>
      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-white/60 p-2 font-mono">{texto.trim() || "(nenhum texto)"}</pre>
    </details>
  );
}
