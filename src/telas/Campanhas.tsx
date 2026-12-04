import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { Aviso, Botao, Campo, Cartao, entrada, Selo, Titulo, Vazio } from "../components/Ui";
import { col } from "../lib/dados";
import type { Dados } from "../lib/dados";
import { criarCampanha, elegiveis } from "../lib/campanha";
import { ROT_TEMPO, ROT_VALOR } from "../lib/calculo";

export default function Campanhas({ d, preset, ir }: { d: Dados; preset?: { t: string; v: string }; ir: (t: string) => void }) {
  const [nome, setNome] = useState("");
  const [t, setT] = useState(preset?.t || "sumido");
  const [v, setV] = useState(preset?.v || "todas");
  const [toques, setToques] = useState(3);
  const [dias, setDias] = useState(7);
  const [ocup, setOcup] = useState(false);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const qtd = elegiveis(d, t, v).length;

  const criar = async () => {
    setErro("");
    setOk("");
    if (!nome.trim()) return setErro("Dê um nome para a campanha.");
    if (qtd === 0) return setErro("Nenhum cliente com telefone entra neste quadro agora.");
    setOcup(true);
    try {
      const r = await criarCampanha(d, { nome: nome.trim(), faixa_tempo: t as never, faixa_valor: v as never, toques, dias_entre_toques: dias });
      setOk(`Campanha criada com ${r.total} clientes${r.puladas ? ` (${r.puladas} foram para não incomodar)` : ""}. Agora aprove as mensagens.`);
      setNome("");
    } catch {
      setErro("Não foi possível criar a campanha. Tente de novo.");
    } finally {
      setOcup(false);
    }
  };
  const alternar = async (id: string, pausada: boolean) => {
    await col.campanhas.atualizar(id, { status: pausada ? "enviando" : "pausada" });
    await d.recarregar();
  };

  return (
    <>
      <Titulo titulo="Campanhas" texto="Escolha um quadro do mapa. O sistema escreve a sequência de mensagens para você aprovar." />
      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Cartao className="space-y-3 self-start">
          <Campo rotulo="Nome da campanha"><input className={entrada} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Volta dos sumidos" /></Campo>
          <Campo rotulo="Tempo sem comprar">
            <select className={entrada} value={t} onChange={(e) => setT(e.target.value)}>
              <option value="todas">Todos</option>
              {Object.entries(ROT_TEMPO).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Valor que gastaram">
            <select className={entrada} value={v} onChange={(e) => setV(e.target.value)}>
              <option value="todas">Todos</option>
              {Object.entries(ROT_VALOR).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
            </select>
          </Campo>
          <div className="grid grid-cols-2 gap-2">
            <Campo rotulo="Toques (1 a 3)"><input className={entrada} type="number" min={1} max={3} value={toques} onChange={(e) => setToques(Math.min(3, Math.max(1, Number(e.target.value) || 1)))} /></Campo>
            <Campo rotulo="Dias entre toques"><input className={entrada} type="number" min={1} value={dias} onChange={(e) => setDias(Math.max(1, Number(e.target.value) || 7))} /></Campo>
          </div>
          <p className="text-sm text-stone-700"><b>{qtd}</b> clientes entram (com telefone, fora de saiu e não incomodar).</p>
          <Aviso>Canal: WhatsApp um por um. O envio pela API oficial e por e-mail precisa de servidor e não roda aqui.</Aviso>
          {erro && <p className="text-sm text-rose-700">{erro}</p>}
          {ok && <Aviso cor="azul">{ok} <button className="font-semibold underline" onClick={() => ir("aprovar")}>Ir para Aprovar</button></Aviso>}
          <Botao onClick={criar} disabled={ocup} className="w-full">{ocup ? "Criando..." : "Criar campanha"}</Botao>
        </Cartao>
        <div className="space-y-3">
          {d.campanhas.length === 0 ? (
            <Vazio titulo="Nenhuma campanha ainda" texto="Crie a primeira ao lado, ou abra o Mapa e toque num quadro para começar com ele." />
          ) : d.campanhas.map((c) => {
            const ms = d.mensagens.filter((m) => m.campanha_id === c.id);
            const ids = new Set(ms.map((m) => m.cliente_id));
            const n = (s: string) => ms.filter((m) => m.status === s).length;
            const resp = new Set(d.recebidas.filter((r) => ids.has(r.cliente_id)).map((r) => r.cliente_id)).size;
            const volt = d.clientes.filter((x) => ids.has(x.id) && x.status === "voltou").length;
            const pausada = c.status === "pausada";
            return (
              <Cartao key={c.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{c.nome}</p>
                    <p className="text-xs text-stone-600">{c.faixa_tempo === "todas" ? "Todos" : ROT_TEMPO[c.faixa_tempo]} · {c.faixa_valor === "todas" ? "todos os valores" : ROT_VALOR[c.faixa_valor]} · {c.toques} toques a cada {c.dias_entre_toques} dias</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Selo cor={pausada ? "ambar" : "verde"}>{pausada ? "Pausada" : "Ativa"}</Selo>
                    <Botao tipo="sec" onClick={() => alternar(c.id, pausada)}>{pausada ? <><Play size={16} /> Retomar</> : <><Pause size={16} /> Pausar</>}</Botao>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-5 gap-2 text-center">
                  {([["Sugeridas", n("sugerida")], ["Aprovadas", n("aprovada")], ["Enviadas", n("enviada")], ["Respostas", resp], ["Voltaram", volt]] as [string, number][]).map(([r, x]) => (
                    <div key={r} className="rounded-lg bg-stone-100 p-2"><p className="font-semibold">{x}</p><p className="text-[11px] text-stone-600">{r}</p></div>
                  ))}
                </div>
              </Cartao>
            );
          })}
        </div>
      </div>
    </>
  );
}
