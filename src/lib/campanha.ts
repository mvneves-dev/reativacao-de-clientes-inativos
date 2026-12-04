import { col, lote } from "./dados";
import type { Dados } from "./dados";
import { hoje } from "./calculo";
import { log, mudarStatus } from "./acoes";
import { gerar } from "./mensagens";
import type { Campanha, Cliente } from "./tipos";

export type FormCampanha = Pick<Campanha, "nome" | "faixa_tempo" | "faixa_valor" | "toques" | "dias_entre_toques">;

export function elegiveis(d: Dados, t: string, v: string): Cliente[] {
  const ativas = new Set(d.campanhas.filter((c) => c.status !== "encerrada").map((c) => c.id));
  const ocupados = new Set(d.mensagens.filter((m) => ativas.has(m.campanha_id) && (m.status === "sugerida" || m.status === "aprovada")).map((m) => m.cliente_id));
  return d.clientes.filter(
    (c) =>
      (t === "todas" || c.faixa_tempo === t) &&
      (v === "todas" || c.faixa_valor === v) &&
      (c.status === "na_base" || c.status === "em_campanha") &&
      !!c.telefone &&
      (!c.descansa_ate || c.descansa_ate <= hoje()) &&
      !ocupados.has(c.id)
  );
}

export async function criarCampanha(d: Dados, f: FormCampanha) {
  const camp = await col.campanhas.criar({ ...f, canal: "um_por_um", status: "aprovando" });
  const lista = elegiveis(d, f.faixa_tempo, f.faixa_valor);
  const msgs: Omit<import("./tipos").Mensagem, "id" | "criado_em" | "atualizado_em">[] = [];
  const puladas: { c: Cliente; motivo: string }[] = [];
  for (const c of lista) {
    const g1 = gerar(c, 1, d.cfg);
    if (g1.pular) {
      puladas.push({ c, motivo: g1.motivo });
      continue;
    }
    for (let t = 1; t <= f.toques; t++) {
      const g = gerar(c, t, d.cfg);
      msgs.push({ campanha_id: camp.id, cliente_id: c.id, toque: t, tipo_abordagem: g.tipo, texto: g.texto, porque: g.porque, status: "sugerida" });
    }
  }
  await lote(msgs, (m) => col.mensagens.criar(m), 10);
  await lote(puladas, (p) => mudarStatus(d, p.c, "nao_incomodar", p.motivo));
  await log("sugestao", `${camp.nome}: ${msgs.filter((m) => m.toque === 1).length} clientes, ${puladas.length} pulados`);
  await d.recarregar();
  return { total: lista.length - puladas.length, puladas: puladas.length };
}
