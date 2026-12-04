import { useState } from "react";
import { addDays, format, parseISO } from "date-fns";
import { MessageCircle } from "lucide-react";
import { Aviso, Botao, Cartao, Selo, Titulo, Vazio } from "../components/Ui";
import { col } from "../lib/dados";
import type { Dados } from "../lib/dados";
import { log } from "../lib/acoes";
import { dataBR, diaLocal, hoje, horarioAgora } from "../lib/calculo";
import type { Mensagem } from "../lib/tipos";

export default function Hoje({ d, ir }: { d: Dados; ir: (t: string) => void }) {
  const [ocup, setOcup] = useState("");
  const limite = Math.max(0, Math.min(d.cfg.limite_dia ?? 20, 20));
  const [erro, setErro] = useState("");
  const [abertas, setAbertas] = useState<string[]>([]);
  const enviadasHoje = d.mensagens.filter((m) => m.status === "enviada" && diaLocal(m.enviada_em) === hoje()).length;
  const dentro = horarioAgora();
  const ativas = new Set(d.campanhas.filter((c) => c.status !== "pausada" && c.status !== "encerrada").map((c) => c.id));
  const prontas: Mensagem[] = [];
  const agendadas: { m: Mensagem; quando: string }[] = [];
  for (const m of d.mensagens.filter((x) => (x.status === "aprovada" && ativas.has(x.campanha_id)) || x.registro_pendente)) {
    const c = d.clientes.find((x) => x.id === m.cliente_id);
    if (!c || (!m.registro_pendente && (!["na_base", "em_campanha"].includes(c.status) || (c.descansa_ate && c.descansa_ate > hoje())))) continue;
    if (m.registro_pendente) { prontas.push(m); continue; }
    if (m.toque === 1) {
      prontas.push(m);
      continue;
    }
    const prev = d.mensagens.find((x) => x.campanha_id === m.campanha_id && x.cliente_id === m.cliente_id && x.toque === m.toque - 1);
    const camp = d.campanhas.find((x) => x.id === m.campanha_id);
    if (prev?.status !== "enviada" || !camp) continue;
    const quando = format(addDays(parseISO(diaLocal(prev.enviada_em)), camp.dias_entre_toques), "yyyy-MM-dd");
    if (quando <= hoje()) prontas.push(m);
    else agendadas.push({ m, quando });
  }
  const podeEnviar = dentro && enviadasHoje < limite;

  const abrir = (m: Mensagem) => {
    const c = d.clientes.find((x) => x.id === m.cliente_id);
    if (!c?.telefone || c.exemplo || !podeEnviar || ocup) return;
    window.open(`https://wa.me/${c.telefone}?text=${encodeURIComponent(m.texto)}`, "_blank", "noopener,noreferrer");
    setAbertas(ids => ids.includes(m.id) ? ids : [...ids, m.id]);
  };
  const confirmar = async (m: Mensagem) => {
    const c = d.clientes.find(x => x.id === m.cliente_id);
    if (!c || c.exemplo || ocup || (!m.registro_pendente && !abertas.includes(m.id))) return;
    setOcup(m.id); setErro("");
    try {
      if (!m.registro_pendente) await col.mensagens.atualizar(m.id, { status: "enviada", enviada_em: new Date().toISOString(), registro_pendente: true });
      const camp = d.campanhas.find((x) => x.id === m.campanha_id);
      const ultimo = camp && m.toque >= camp.toques;
      const atual = (await col.clientes.listar()).find(x => x.id === c.id);
      if (atual && ["na_base", "em_campanha"].includes(atual.status)) await col.clientes.atualizar(c.id, { status: "em_campanha", exemplo: false, ...(ultimo ? { descansa_ate: format(addDays(new Date(), 90), "yyyy-MM-dd") } : {}) });
      await col.mensagens.atualizar(m.id, { registro_pendente: false });
      await log("envio", `${c.nome}, toque ${m.toque} (envio confirmado por você)`);
      await d.recarregar();
    } catch {
      setErro("Não foi possível concluir o registro. Confira a conversa antes de repetir a mensagem. Você pode tentar salvar novamente.");
    } finally {
      setOcup("");
    }
  };
  const nome = (id: string) => d.clientes.find((c) => c.id === id);
  return (
    <>
      <Titulo titulo="Hoje" texto="Envio um por um: o botão abre o WhatsApp com a mensagem pronta e você aperta enviar." />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Cartao><p className="text-2xl font-semibold">{enviadasHoje} de {limite}</p><p className="text-xs text-stone-600">Enviadas hoje (limite do dia)</p></Cartao>
        <Cartao><p className="text-2xl font-semibold">{prontas.length}</p><p className="text-xs text-stone-600">Prontas para enviar</p></Cartao>
        <Cartao><p className="text-2xl font-semibold">{agendadas.length}</p><p className="text-xs text-stone-600">Agendadas para os próximos dias</p></Cartao>
      </div>
      <div className="mb-4 space-y-2">
        {!dentro && <Aviso>Fora do horário de envio. Só de segunda a sexta, das 9h às 19h, e sábado, das 9h às 13h (horário de Brasília). Nunca domingo ou feriado: confira o calendário antes de enviar.</Aviso>}
        <Aviso cor="azul">Saúde do número: sem a API oficial da Meta ela não é medida. Por isso o limite é de no máximo 20 por dia, sempre com você apertando enviar.</Aviso>
      </div>
      {erro && <p role="alert" className="mb-3 text-sm text-rose-700">{erro}</p>}
      {prontas.length === 0 ? (
        <Vazio titulo="Nada para enviar agora" texto="As mensagens aprovadas aparecem aqui. Os toques 2 e 3 aparecem quando chega o dia certo.">
          <Botao onClick={() => ir("aprovar")}>Ir para Aprovar</Botao>
        </Vazio>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {prontas.map((m) => {
            const c = nome(m.cliente_id)!;
            return (
              <Cartao key={m.id} className="space-y-2">
                <div className="flex items-center gap-2"><span className="font-semibold">{c.nome}</span><Selo cor="azul">Toque {m.toque}</Selo>{c.exemplo && <Selo cor="ambar">Exemplo</Selo>}</div>
                <p className="rounded-lg bg-stone-100 p-3 text-sm">{m.texto}</p>
                {c.exemplo ? (
                  <Botao disabled tipo="sec">Exemplo: não envia</Botao>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {!m.registro_pendente && <Botao onClick={() => abrir(m)} disabled={!podeEnviar || !!ocup}><MessageCircle size={16} />Abrir no WhatsApp</Botao>}
                    {(m.registro_pendente || abertas.includes(m.id)) && <Botao tipo="sec" onClick={() => confirmar(m)} disabled={!!ocup}>{ocup === m.id ? "Salvando..." : m.registro_pendente ? "Tentar concluir registro" : "Confirmar que enviei"}</Botao>}
                  </div>
                )}
              </Cartao>
            );
          })}
        </div>
      )}
      {agendadas.length > 0 && (
        <Cartao className="mt-4">
          <h2 className="mb-2 font-semibold">Fila agendada</h2>
          {agendadas.map(({ m, quando }) => (
            <p key={m.id} className="flex justify-between border-b border-stone-100 py-1 text-sm"><span>{nome(m.cliente_id)?.nome} · toque {m.toque}</span><span>{dataBR(quando)}</span></p>
          ))}
        </Cartao>
      )}
    </>
  );
}
