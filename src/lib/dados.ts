import { useCallback, useEffect, useMemo, useState } from "react";
import { db } from "../nucleo";
import { derivar } from "./calculo";
import type { Campanha, Cliente, Compra, Config, Log, Mensagem, Recebida } from "./tipos";

export const col = {
  clientes: db.colecao<Cliente>("clientes"),
  compras: db.colecao<Compra>("compras"),
  campanhas: db.colecao<Campanha>("campanhas"),
  mensagens: db.colecao<Mensagem>("mensagens"),
  recebidas: db.colecao<Recebida>("recebidas"),
  config: db.colecao<Config>("configuracoes"),
  logs: db.colecao<Log>("logs"),
};

export const CONFIG_PADRAO = {
  chave: "geral",
  empresa: "Studio Bella",
  ciclo_padrao: 60,
  ciclos_item: [
    { item: "corte", dias: 30 },
    { item: "limpeza de pele", dias: 45 },
    { item: "coloraÃ§Ã£o", dias: 60 },
  ],
  mudou: "",
  oferecer: "",
  nunca: "",
  limite_dia: 20,
  exemplo_carregado: false,
};

export function novoCliente(p: Partial<Cliente>): Omit<Cliente, "id" | "criado_em" | "atualizado_em"> {
  return {
    nome: "",
    total_gasto: 0,
    num_compras: 0,
    ultima_compra: "",
    ciclo_dias: 60,
    dias_sem_comprar: 0,
    faixa_tempo: "em_dia",
    faixa_valor: "baixo",
    status: "na_base",
    ...p,
  };
}

export async function lote<T>(itens: T[], fn: (x: T) => Promise<unknown>, n = 8) {
  for (let i = 0; i < itens.length; i += n) await Promise.all(itens.slice(i, i + n).map(fn));
}

export function useDados() {
  const [raw, setRaw] = useState<{ cl: Cliente[]; co: Compra[]; ca: Campanha[]; me: Mensagem[]; re: Recebida[]; cfg: Config } | null>(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    try {
      const [cl, co, ca, me, re, cf] = await Promise.all([
        col.clientes.listar(),
        col.compras.listar(),
        col.campanhas.listar(),
        col.mensagens.listar(),
        col.recebidas.listar(),
        col.config.listar(),
      ]);
      let cfg = cf.filter((x) => x.chave === "geral").pop();
      if (!cfg) cfg = await col.config.criar(CONFIG_PADRAO);
      setRaw({ cl, co, ca, me, re, cfg });
      setErro("");
    } catch {
      setErro("NÃ£o foi possÃ­vel carregar os dados. Verifique a conexÃ£o e tente de novo.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void recarregar();
    return db.observar(() => { void recarregar(); });
  }, [recarregar]);

  const clientes = useMemo(() => (raw ? derivar(raw.cl, raw.co, raw.cfg) : []), [raw]);
  return {
    carregando,
    erro,
    recarregar,
    clientes,
    compras: raw?.co ?? [],
    campanhas: raw?.ca ?? [],
    mensagens: raw?.me ?? [],
    recebidas: raw?.re ?? [],
    cfg: raw?.cfg ?? ({ ...CONFIG_PADRAO, id: "", criado_em: "", atualizado_em: "" } as Config),
  };
}

export type Dados = ReturnType<typeof useDados>;


