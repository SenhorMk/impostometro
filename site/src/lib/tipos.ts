/** Formatos trocados entre o navegador, a nossa API e a calculadora oficial. */

export type PedidoCalculo = {
  tipo: "ncm" | "nbs";
  codigo: string; // NCM (8 dígitos) ou NBS (9 dígitos)
  cClassTrib: string; // classificação tributária (6 dígitos)
  valor: number; // valor da venda em reais
  municipio: number; // código IBGE
  uf: string;
  data?: string; // AAAA-MM-DD; padrão: hoje; antes de 01/03/2027 (início da cobrança) usa 01/03/2027
  /** só para produto com Imposto Seletivo: a pessoa revende (comprou pronto) ou fabrica/importa */
  seletivo?: "revenda" | "fabricacao";
};

/** Imposto Seletivo no resultado (ver src/lib/imposto-seletivo.ts). */
export type InfoSeletivo = {
  grupo: string; // ex.: "Bebidas alcoólicas"
  /** revenda = calculado com IS zero (classificação oficial 200007); fabricacao = não calculado */
  situacao?: "revenda" | "fabricacao";
  cClassTrib?: string;
  fundamentacao?: string; // artigo citado na memória oficial do IS
  memoria?: string; // memória de cálculo oficial do IS
};

export type ParteTributo = {
  aliquota: number; // % nominal
  reducao: number; // % de redução
  aliquotaEfetiva: number; // % depois da redução
  valor: number; // R$
  memoria?: string; // texto oficial da memória de cálculo
};

export type ResultadoCalculo =
  | {
      ok: true;
      estado: "CALCULADO" | "CALCULO_SIMULADO";
      base: number;
      cbs: ParteTributo;
      ibsEstadual: ParteTributo;
      ibsMunicipal: ParteTributo;
      ibsTotal: number;
      total: number;
      percentualSobreVenda: number;
      fundamentacao?: string; // ex.: "Art. 129"
      semAliquota: boolean; // imunidade / não incidência
      impostoSeletivo?: InfoSeletivo;
      dataFatoGerador: string;
      versaoMotor: string;
      versaoTabelaMotor: string;
      versaoTabelaAliquotas: string;
      periodoAliquotas: {
        id: string;
        status: string;
        /** norma que fixou a alíquota, quando já publicada (ex.: "Resolução do Senado nº 61/2026") */
        norma?: string;
        explicacaoCbs: string;
        explicacaoIbs: string;
        fontes: { titulo: string; url: string }[];
      };
    }
  | {
      ok: false;
      estado: string; // INCONSISTENCIA_ENTRADA, NAO_IMPLEMENTADO, FALHA_TECNICA, FORA_DO_AR...
      mensagem: string;
      codigoErro?: string;
      /** produto com Imposto Seletivo: a tela pergunta se a pessoa revende ou fabrica */
      impostoSeletivo?: InfoSeletivo;
    };
