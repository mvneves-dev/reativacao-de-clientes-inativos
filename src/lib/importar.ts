import { col, lote, novoCliente } from "./dados";
import type { Dados } from "./dados";
import { hoje } from "./calculo";
import { normTel, parseData, parseValor } from "./csv";
import { log } from "./acoes";
import type { Status } from "./tipos";

export type Registro = { nome: string; telefone?: string; email?: string; data: string; valor: number; item: string; num?: number };
export type Analise = { lidas: number; validos: Registro[]; unicos: number; telInvalidos: number; semCompra: number; futuras: number; semContato: number };

const chave = (r: { telefone?: string; email?: string }) => r.telefone || (r.email || "").toLowerCase();

export function analisar(linhas: string[][], mapa: Record<string, number>): Analise {
  const get = (l: string[], c: string) => (mapa[c] >= 0 && mapa[c] !== undefined ? (l[mapa[c]] || "").trim() : "");
  const a: Analise = { lidas: linhas.length, validos: [], unicos: 0, telInvalidos: 0, semCompra: 0, futuras: 0, semContato: 0 };
  for (const l of linhas) {
    const rawTel = get(l, "telefone");
    const telefone = rawTel ? normTel(rawTel) : undefined;
    if (rawTel && !telefone) a.telInvalidos++;
    const email = get(l, "email").toLowerCase() || undefined;
    const data = parseData(get(l, "data"));
    if (!data) {
      a.semCompra++;
      continue;
    }
    if (data > hoje()) {
      a.futuras++;
      continue;
    }
    if (!telefone && !email) {
      a.semContato++;
      continue;
    }
    a.validos.push({
      nome: get(l, "nome") || "Sem nome",
      telefone,
      email,
      data,
      valor: parseValor(get(l, "valor")),
      item: get(l, "item") || "Compra",
      num: Number(get(l, "num")) || undefined,
    });
  }
  a.unicos = new Set(a.validos.map(chave)).size;
  return a;
}

const FIXOS: Status[] = ["saiu", "nao_incomodar", "nao_quer"];

export async function salvar(d: Dados, regs: Registro[], porCliente: boolean, origem: string) {
  const grupos = new Map<string, Registro[]>();
  regs.forEach((r) => grupos.set(chave(r), [...(grupos.get(chave(r)) || []), r]));
  let novos = 0;
  let atualizados = 0;
  let compras = 0;
  let voltaram = 0;
  await lote([...grupos.entries()], async ([k, rs]) => {
    const ex = d.clientes.find((c) => (c.telefone && c.telefone === k) || (c.email && c.email.toLowerCase() === k));
    const ultima = rs.reduce((m, r) => (r.data > m ? r.data : m), "");
    const antes = porCliente ? Math.max(0, (rs[0].num || 1) - 1) : 0;
    let id = ex?.id;
    if (ex) {
      atualizados++;
      await col.clientes.atualizar(ex.id, {
        telefone: ex.telefone || rs[0].telefone,
        email: ex.email || rs[0].email,
        origem_da_lista: origem,
        compras_antes: Math.max(ex.compras_antes || 0, antes),
      });
    } else {
      novos++;
      const c = await col.clientes.criar(
        novoCliente({ nome: rs[0].nome, telefone: rs[0].telefone, email: rs[0].email, ultima_compra: ultima, ultimo_item: rs[0].item, origem_da_lista: origem, compras_antes: antes })
      );
      id = c.id;
    }
    const jaTem = d.compras.filter((x) => x.cliente_id === id);
    const enviadas = d.mensagens.filter((m) => m.cliente_id === id && m.status === "enviada" && m.enviada_em).map((m) => m.enviada_em!.slice(0, 10)).sort();
    let voltou = false;
    for (const r of rs) {
      if (jaTem.some((x) => x.data === r.data && x.valor === r.valor && x.item === r.item)) continue;
      const depois = enviadas.length > 0 && r.data > enviadas[0];
      if (depois) voltou = true;
      compras++;
      await col.compras.criar({ cliente_id: id!, data: r.data, valor: r.valor, item: r.item, origem: depois ? "depois_da_campanha" : "importacao" });
    }
    if (ex && voltou && !FIXOS.includes(ex.status)) {
      voltaram++;
      await col.clientes.atualizar(ex.id, { status: "voltou" });
    }
  });
  await log("importacao", `${novos} novos, ${atualizados} atualizados, ${compras} compras, origem: ${origem}`);
  await d.recarregar();
  return { novos, atualizados, compras, voltaram };
}
