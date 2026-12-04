import { differenceInCalendarDays, format, parseISO } from "date-fns";
import type { Cliente, Compra, Config, FaixaTempo, FaixaValor, Status } from "./tipos";

export const hoje = () => format(new Date(), "yyyy-MM-dd");
export const diaLocal = (iso?: string) => (iso ? format(new Date(iso), "yyyy-MM-dd") : "");
export const dinheiro = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dataBR = (s?: string) => {
  if (!s) return "-";
  try {
    return format(parseISO(s.slice(0, 10)), "dd/MM/yyyy");
  } catch {
    return s;
  }
};
export const somar = (a: number[]) => a.reduce((x, y) => x + y, 0);

export const ROT_TEMPO: Record<FaixaTempo, string> = {
  em_dia: "Em dia",
  atrasado: "Atrasado",
  esfriando: "Esfriando",
  sumido: "Sumido",
};
export const ROT_VALOR: Record<FaixaValor, string> = { alto: "Valor alto", medio: "Valor médio", baixo: "Valor baixo" };
export const ROT_STATUS: Record<Status, string> = {
  na_base: "Na base",
  em_campanha: "Em campanha",
  respondeu: "Respondeu",
  voltou: "Voltou",
  nao_quer: "Não quer",
  saiu: "Saiu",
  nao_incomodar: "Não incomodar",
};

const mediana = (v: number[]) => {
  const o = [...v].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : Math.round((o[m - 1] + o[m]) / 2);
};

export function cicloItem(item: string | undefined, cfg: Config) {
  const it = (item || "").toLowerCase();
  const achou = cfg.ciclos_item.find((x) => x.item && it.includes(x.item.toLowerCase()));
  return achou ? achou.dias : cfg.ciclo_padrao || 60;
}

export function derivar(cl: Cliente[], co: Compra[], cfg: Config): Cliente[] {
  const por = new Map<string, Compra[]>();
  co.forEach((x) => {
    const l = por.get(x.cliente_id) || [];
    l.push(x);
    por.set(x.cliente_id, l);
  });
  const base = cl.map((c) => {
    const cs = [...(por.get(c.id) || [])].sort((a, b) => a.data.localeCompare(b.data));
    const ult = cs.length ? cs[cs.length - 1] : null;
    const ultima = ult ? ult.data : c.ultima_compra;
    const total = cs.length ? somar(cs.map((x) => x.valor)) : c.total_gasto;
    const n = cs.length + (c.compras_antes || 0) || c.num_compras;
    const item = ult ? ult.item : c.ultimo_item;
    let ciclo = 0;
    if (cs.length >= 2) {
      const iv = cs
        .slice(1)
        .map((x, i) => differenceInCalendarDays(parseISO(x.data), parseISO(cs[i].data)))
        .filter((v) => v > 0);
      if (iv.length) ciclo = mediana(iv);
    }
    if (!ciclo) ciclo = cicloItem(item, cfg);
    const dias = Math.max(0, differenceInCalendarDays(new Date(), parseISO(ultima)));
    const r = dias / ciclo;
    const ft: FaixaTempo = dias > 365 || r > 4 ? "sumido" : r > 2 ? "esfriando" : r > 1 ? "atrasado" : "em_dia";
    return { ...c, ultima_compra: ultima, total_gasto: total, num_compras: n, ultimo_item: item, ciclo_dias: ciclo, dias_sem_comprar: dias, faixa_tempo: ft };
  });
  const ord = [...base].sort((a, b) => b.total_gasto - a.total_gasto);
  const n = ord.length;
  const rank = new Map(ord.map((c, i) => [c.id, i]));
  return base.map((c) => {
    const r = rank.get(c.id) ?? 0;
    const fv: FaixaValor = r < Math.ceil(n * 0.2) ? "alto" : r < Math.ceil(n * 0.5) ? "medio" : "baixo";
    return { ...c, faixa_valor: fv };
  });
}

export function horarioAgora(d = new Date()) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", hour12: false }).formatToParts(d);
  const dia = p.find((x) => x.type === "weekday")?.value || "";
  const h = Number(p.find((x) => x.type === "hour")?.value || 0) % 24;
  if (dia === "Sun") return false;
  if (dia === "Sat") return h >= 9 && h < 13;
  return h >= 9 && h < 19;
}
