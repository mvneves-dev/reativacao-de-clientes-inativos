import { ia } from "../nucleo";
import type { Cliente, Config, Mensagem } from "./tipos";

export async function reescrever(c: Cliente, m: Mensagem, cfg: Config, texto: string) {
  const r = await ia.perguntar("reescrever-mensagem", {
    max_tokens: 700, response_format: { type: "json_object" },
    messages: [{ role: "system", content: 'Reescreva uma mensagem curta de reativação em português do Brasil, sem pressionar. Use apenas histórico e oferta informados. Respeite o campo nunca. Não invente desconto, preço, disponibilidade nem prioridade de agenda. Inclua opção de responder SAIR. Entregue JSON {"texto":"","porque":""}. Apenas rascunho para aprovação humana.' }, { role: "user", content: JSON.stringify({ cliente: c, toque: m.toque, empresa: cfg.empresa, novidade: cfg.mudou, oferta: cfg.oferecer, nunca: cfg.nunca, texto }) }],
  }) as { choices?: { message?: { content?: string } }[] };
  let j: { texto?: unknown; porque?: unknown };
  try { j = JSON.parse(r.choices?.[0]?.message?.content ?? ""); } catch { throw new Error("A API não retornou um rascunho JSON válido."); }
  if (typeof j.texto !== "string" || !j.texto.trim() || j.texto.length > 2000) throw new Error("A IA retornou um texto inválido.");
  const textoFinal = j.texto.trim();
  return { texto: textoFinal + (/\bsair\b/i.test(textoFinal) ? "" : " Se não quiser receber, responda SAIR."), porque: typeof j.porque === "string" ? j.porque.slice(0, 600) : "Rascunho revisado pelo modelo configurado" };
}
