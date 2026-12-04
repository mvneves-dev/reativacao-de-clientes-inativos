import { format, subDays } from "date-fns";
import { col, lote, novoCliente } from "./dados";
import type { Dados } from "./dados";

const NOMES =
  "Ana Souza,Bruna Lima,Camila Rocha,Daniela Alves,Elaine Costa,Fernanda Dias,Gabriela Nunes,Helena Prado,Isabela Matos,Juliana Reis,Karina Melo,Larissa Faria,Mariana Teixeira,Natália Borges,Olívia Ramos,Patrícia Viana,Quitéria Lopes,Renata Campos,Sabrina Pires,Tatiana Moraes,Vanessa Duarte,Wanda Freitas,Yasmin Barros,Zilda Cardoso,Adriana Gomes,Beatriz Santana,Cláudia Neves,Débora Salles,Eliane Torres,Flávia Mendes,Graziela Ribeiro,Heloísa Pinto,Ingrid Araújo,Joana Cunha,Kelly Monteiro,Letícia Farias,Michele Andrade,Noemi Castro,Paula Vidal,Rafaela Xavier".split(",");

const ITENS: [string, number, number][] = [
  ["Corte", 30, 70],
  ["Escova", 30, 60],
  ["Coloração", 60, 180],
  ["Manicure", 15, 40],
  ["Limpeza de pele", 45, 130],
  ["Hidratação", 40, 90],
];

export async function carregarExemplo(d: Dados) {
  await col.config.atualizar(d.cfg.id, { exemplo_carregado: true });
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const dia = (n: number) => format(subDays(new Date(), Math.round(n)), "yyyy-MM-dd");
  const planos = NOMES.map((nome, i) => {
    const [item, ciclo, preco] = ITENS[(i * 7 + (i % 5)) % 6];
    const n = [1, 2, 3, 4, 5][i % 5];
    const inter = Math.round(ciclo * (0.8 + rnd() * 0.6));
    const ult = Math.max(3, Math.min(10 + rnd() * 510, 540 - (n - 1) * inter));
    const compras = Array.from({ length: n }, (_, k) => ({
      data: dia(ult + k * inter),
      valor: Math.round(preco * (0.9 + rnd() * 0.25)),
      item,
    }));
    return { nome, i, compras, item };
  });
  const criados = await Promise.all(
    planos.map((p) =>
      col.clientes.criar(
        novoCliente({
          nome: p.nome,
          telefone: `5511${9}${80000000 + p.i * 137}`,
          email: `${p.nome.split(" ")[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}@exemplo.com`,
          ultima_compra: p.compras[0].data,
          ultimo_item: p.item,
          origem_da_lista: "Dados de exemplo",
          exemplo: true,
          observacao: p.i === 7 ? "Reclamou do atendimento na última visita" : "",
          status: p.i === 13 ? "nao_incomodar" : "na_base",
          motivo: p.i === 13 ? "Pediu reembolso" : "",
        })
      )
    )
  );
  const todas = planos.flatMap((p, k) => p.compras.map((c) => ({ ...c, cliente_id: criados[k].id, origem: "importacao" as const })));
  await lote(todas, (c) => col.compras.criar(c), 10);
  await d.recarregar();
}

export async function apagarExemplo(d: Dados) {
  const usados = new Set([...d.mensagens.filter(m => m.personalizada).map(m => m.cliente_id), ...d.compras.filter(c => c.origem !== "importacao").map(c => c.cliente_id), ...d.recebidas.map(r => r.cliente_id)]);
  await col.config.atualizar(d.cfg.id, { exemplo_carregado: true });
  for (const c of d.clientes.filter(c => c.exemplo && usados.has(c.id))) await col.clientes.atualizar(c.id, { exemplo: false });
  const ids = new Set(d.clientes.filter((c) => c.exemplo && !usados.has(c.id)).map((c) => c.id));
  const camps = new Set(d.mensagens.filter((m) => ids.has(m.cliente_id)).map((m) => m.campanha_id));
  await lote(d.compras.filter((x) => ids.has(x.cliente_id)), (x) => col.compras.remover(x.id), 10);
  await lote(d.mensagens.filter((x) => ids.has(x.cliente_id)), (x) => col.mensagens.remover(x.id), 10);
  await lote(d.recebidas.filter((x) => ids.has(x.cliente_id)), (x) => col.recebidas.remover(x.id), 10);
  await lote([...ids], (id) => col.clientes.remover(id), 10);
  const restantes = new Set(d.mensagens.filter((m) => !ids.has(m.cliente_id)).map((m) => m.campanha_id));
  await lote(d.campanhas.filter((c) => camps.has(c.id) && !restantes.has(c.id)), (c) => col.campanhas.remover(c.id));
  await d.recarregar();
}
