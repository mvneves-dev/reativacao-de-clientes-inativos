import { col, lote } from "./dados";
import type { Dados } from "./dados";
import type { Cliente, Status } from "./tipos";

export async function log(tipo: string, detalhe: string) {
  try {
    await col.logs.criar({ tipo, detalhe });
  } catch {
    /* o registro não pode travar o uso */
  }
}

const PARAM: Status[] = ["respondeu", "voltou", "nao_quer", "saiu", "nao_incomodar"];

export async function mudarStatus(d: Dados, c: Cliente, status: Status, motivo?: string) {
  await col.clientes.atualizar(c.id, { status, motivo: motivo ?? c.motivo ?? "", exemplo: false });
  if (PARAM.includes(status)) {
    const pend = d.mensagens.filter((m) => m.cliente_id === c.id && (m.status === "sugerida" || m.status === "aprovada"));
    await lote(pend, (m) => col.mensagens.atualizar(m.id, { status: "pulada" }));
  }
  await log(status === "saiu" ? "saida" : "status", `${c.nome}: ${status}${motivo ? ` (${motivo})` : ""}`);
}
