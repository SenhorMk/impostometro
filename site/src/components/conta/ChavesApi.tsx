"use client";

/**
 * API e integrações (T68), em Minha conta. Cria e revoga chaves da API pública e mostra o uso.
 * Listar e ler o uso: direto no banco com a sessão (RLS, só a própria conta).
 * Criar e revogar: rota /api/conta/chaves (o banco guarda só o sha-256 da chave).
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LIMITE_CHAVES_ATIVAS, resumirUso, usoPorDia, type UsoDiario } from "@/lib/chaves-api";
import { ENDERECO_MCP_CONTA } from "@/lib/config";
import { cabecalhoLogin } from "@/lib/sessao";
import { supabase } from "@/lib/supabase-navegador";
import { CopiarEndereco } from "../CopiarEndereco";
import { Bloco, TituloSecao } from "./PainelConta";

type Chave = { id: string; nome: string; prefixo: string; criada_em: string; ultimo_uso_em: string | null; revogada_em: string | null };

const dia = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });
const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const numero = new Intl.NumberFormat("pt-BR");
const hojeSp = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export function ChavesApi() {
  const [chaves, setChaves] = useState<Chave[] | null | "sem-banco">(null);
  const [uso, setUso] = useState<UsoDiario[]>([]);
  const [nome, setNome] = useState("");
  const [nova, setNova] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const carregar = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const desde = new Date(Date.now() - 31 * 86_400_000).toISOString().slice(0, 10);
    const [c, u] = await Promise.all([
      sb.from("chaves_api").select("id, nome, prefixo, criada_em, ultimo_uso_em, revogada_em").order("criada_em", { ascending: false }),
      sb.from("uso_api_diario").select("chave_id, dia, rota, pedidos, erros").gte("dia", desde),
    ]);
    if (c.error) return setChaves("sem-banco");
    setChaves((c.data ?? []) as Chave[]);
    setUso((u.data ?? []) as UsoDiario[]);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega do Supabase ao abrir
    void carregar();
  }, [carregar]);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setAviso(null);
    try {
      const r = await fetch("/api/conta/chaves", { method: "POST", headers: { "Content-Type": "application/json", ...(await cabecalhoLogin()) }, body: JSON.stringify({ nome }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.erro ?? "Não deu para criar.");
      setNova(d.chave);
      setNome("");
      void carregar();
    } catch (falha) {
      setAviso({ ok: false, texto: falha instanceof Error ? falha.message : "Não deu para criar." });
    } finally {
      setOcupado(false);
    }
  }

  async function revogar(c: Chave) {
    if (!window.confirm(`Revogar a chave "${c.nome}"? Os sistemas que usam ela param de funcionar em até 1 minuto.`)) return;
    const r = await fetch(`/api/conta/chaves?id=${c.id}`, { method: "DELETE", headers: await cabecalhoLogin() });
    const d = await r.json().catch(() => ({}));
    setAviso(r.ok ? { ok: true, texto: `Chave "${c.nome}" revogada.` } : { ok: false, texto: d.erro ?? "Não deu para revogar." });
    void carregar();
  }

  const ativas = Array.isArray(chaves) ? chaves.filter((c) => !c.revogada_em) : [];
  const porChave = resumirUso(uso);
  const dias = usoPorDia(uso, hojeSp(), 30);
  const maximo = Math.max(1, ...dias.map((d) => d.pedidos));
  const total = dias.reduce((s, d) => s + d.pedidos, 0);

  return (
    <div className="space-y-6">
      <TituloSecao titulo="API e integrações">
        Ligue o Calcula Reforma no seu sistema (ERP, planilha, site) ou no seu assistente de IA. A API funciona sem chave; com chave, o limite é 10 vezes maior e
        você vê aqui quanto usou.{" "}
        <Link href="/desenvolvedores" className="underline">
          Documentação para desenvolvedores
        </Link>
      </TituloSecao>

      <Bloco titulo="Chaves de API">
        {chaves === "sem-banco" && <p className="mt-2 text-sm text-suave">As chaves de API estão sendo ligadas. Volte em breve; enquanto isso, a API funciona sem chave.</p>}
        {nova && (
          <div className="mt-3 border border-amber-300 bg-amber-50 p-4 text-sm">
            <p className="font-semibold text-amber-900">Copie a chave agora: ela não aparece de novo.</p>
            <div className="mt-3">
              <CopiarEndereco endereco={nova} rotulo="Sua chave nova" />
            </div>
            <p className="mt-2 text-amber-900">Guarde como uma senha. Use no cabeçalho <code className="font-mono">Authorization: Bearer ...</code> ou <code className="font-mono">X-Api-Key</code>.</p>
            <button type="button" className="botao-secundario mt-3" onClick={() => setNova(null)}>
              Já copiei
            </button>
          </div>
        )}
        {Array.isArray(chaves) && (
          <>
            {ativas.length < LIMITE_CHAVES_ATIVAS ? (
              <form onSubmit={criar} className="mt-3 flex flex-wrap items-end gap-3">
                <label className="flex-1 text-sm">
                  <span className="font-medium">Nome da chave</span>
                  <input className="campo mt-1 w-full" value={nome} maxLength={60} placeholder="Ex.: ERP da loja" onChange={(e) => setNome(e.target.value)} />
                </label>
                <button type="submit" className="botao-primario" disabled={ocupado || !nome.trim()}>
                  {ocupado ? "Criando…" : "Criar chave"}
                </button>
              </form>
            ) : (
              <p className="mt-2 text-sm text-suave">Você já tem {LIMITE_CHAVES_ATIVAS} chaves ativas. Revogue uma para criar outra.</p>
            )}
            {chaves.length === 0 ? (
              <p className="mt-4 text-sm text-suave">Nenhuma chave criada.</p>
            ) : (
              <ul className="mt-4 divide-y divide-borda border border-borda">
                {chaves.map((c) => {
                  const u = porChave.get(c.id);
                  return (
                    <li key={c.id} className={`flex flex-wrap items-center justify-between gap-3 p-3 text-sm ${c.revogada_em ? "opacity-60" : ""}`}>
                      <div>
                        <p className="font-medium">
                          {c.nome} <code className="ml-1 font-mono text-xs text-suave">{c.prefixo}…</code>
                        </p>
                        <p className="text-suave">
                          Criada em {dia.format(new Date(c.criada_em))}
                          {c.ultimo_uso_em ? ` · último uso ${quando.format(new Date(c.ultimo_uso_em))}` : " · nunca usada"}
                          {u ? ` · ${numero.format(u.pedidos)} pedidos em 30 dias (${numero.format(u.erros)} com erro)` : ""}
                          {c.revogada_em ? ` · revogada em ${dia.format(new Date(c.revogada_em))}` : ""}
                        </p>
                      </div>
                      {!c.revogada_em && (
                        <button type="button" className="botao-secundario" onClick={() => revogar(c)}>
                          Revogar
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
        {aviso && (
          <p className={`mt-3 text-sm ${aviso.ok ? "text-marca-700" : "text-red-700"}`} role="status">
            {aviso.texto}
          </p>
        )}
      </Bloco>

      <Bloco titulo="Uso nos últimos 30 dias">
        <p className="mt-1 text-sm text-suave">
          {numero.format(total)} pedidos com as suas chaves. Contamos só a rota e se deu certo; o conteúdo dos pedidos não é guardado.
        </p>
        <div className="mt-4 flex h-28 items-end gap-[3px]" role="img" aria-label={`Pedidos por dia nos últimos 30 dias: ${numero.format(total)} no total`}>
          {dias.map((d) => (
            <div key={d.dia} className="flex-1 bg-tinta/80" style={{ height: `${Math.max(2, (d.pedidos / maximo) * 100)}%`, opacity: d.pedidos ? 1 : 0.15 }} title={`${d.dia.split("-").reverse().join("/")}: ${d.pedidos} pedidos, ${d.erros} com erro`} />
          ))}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[11px] text-suave">
          <span>{dias[0].dia.split("-").reverse().slice(0, 2).join("/")}</span>
          <span>hoje</span>
        </div>
      </Bloco>

      <Bloco titulo="Assistentes de IA">
        <p className="mt-1 text-sm text-suave">
          Para perguntar sobre as suas notas no Claude ou no ChatGPT, use o conector com login. As permissões ficam em{" "}
          <Link href="/conta/seguranca#assistentes" className="underline">
            Acesso e segurança
          </Link>
          .
        </p>
        <div className="mt-3">
          <CopiarEndereco endereco={ENDERECO_MCP_CONTA} rotulo="Conector com login" />
        </div>
      </Bloco>
    </div>
  );
}
