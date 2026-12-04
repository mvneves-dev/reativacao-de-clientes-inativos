export type FaixaTempo = "em_dia" | "atrasado" | "esfriando" | "sumido";
export type FaixaValor = "alto" | "medio" | "baixo";
export type Status = "na_base" | "em_campanha" | "respondeu" | "voltou" | "nao_quer" | "saiu" | "nao_incomodar";

type Base = { id: string; criado_em: string; atualizado_em: string };

export type Cliente = Base & {
  nome: string;
  telefone?: string;
  email?: string;
  observacao?: string;
  total_gasto: number;
  num_compras: number;
  ultima_compra: string;
  ultimo_item?: string;
  ciclo_dias: number;
  dias_sem_comprar: number;
  faixa_tempo: FaixaTempo;
  faixa_valor: FaixaValor;
  status: Status;
  motivo?: string;
  origem_da_lista?: string;
  descansa_ate?: string;
  compras_antes?: number;
  exemplo?: boolean;
};

export type Compra = Base & {
  cliente_id: string;
  data: string;
  valor: number;
  item: string;
  origem: "importacao" | "manual" | "depois_da_campanha";
};

export type Campanha = Base & {
  nome: string;
  faixa_tempo: FaixaTempo | "todas";
  faixa_valor: FaixaValor | "todas";
  canal: "um_por_um";
  status: "aprovando" | "enviando" | "pausada" | "encerrada";
  toques: number;
  dias_entre_toques: number;
};

export type Mensagem = Base & {
  campanha_id: string;
  cliente_id: string;
  toque: number;
  tipo_abordagem: string;
  texto: string;
  porque: string;
  status: "sugerida" | "aprovada" | "enviada" | "pulada";
  aprovada_por?: string;
  enviada_em?: string;
  registro_pendente?: boolean;
  personalizada?: boolean;
};

export type Recebida = Base & {
  cliente_id: string;
  texto: string;
  recebida_em: string;
  classificacao: string;
  resposta_sugerida: string;
  tratada: boolean;
};

export type Config = Base & {
  chave: string;
  empresa: string;
  ciclo_padrao: number;
  ciclos_item: { item: string; dias: number }[];
  mudou: string;
  oferecer: string;
  nunca: string;
  limite_dia: number;
  exemplo_carregado: boolean;
};

export type Log = Base & { tipo: string; detalhe: string };
