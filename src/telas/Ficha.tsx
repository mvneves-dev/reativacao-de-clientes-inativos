import { useState } from "react";
import { Botao, Cartao, entrada, Modal, Selo, COR_TEMPO } from "../components/Ui";
import { col } from "../lib/dados";
import type { Dados } from "../lib/dados";
import { mudarStatus, log } from "../lib/acoes";
import { dataBR, dinheiro, hoje, ROT_STATUS, ROT_TEMPO, ROT_VALOR } from "../lib/calculo";
import type { Cliente, Status } from "../lib/tipos";

export default function Ficha({ c, d, fechar }: { c: Cliente; d: Dados; fechar: () => void }) {
  const [valor, setValor] = useState("");
  const [abrir, setAbrir] = useState(false);
  const [ocup, setOcup] = useState(false);
  const [erro, setErro] = useState("");
  const compras = d.compras.filter((x) => x.cliente_id === c.id).sort((a, b) => b.data.localeCompare(a.data));
  const msgs = d.mensagens.filter((m) => m.cliente_id === c.id).sort((a, b) => a.toque - b.toque);
  const resp = d.recebidas.filter((r) => r.cliente_id === c.id);

  const marcar = async (s: Status, motivo?: string) => {
    setOcup(true);
    try {
      await mudarStatus(d, c, s, motivo);
      await d.recarregar();
    } catch {
      setErro("Não foi possível salvar. Tente de novo.");
    } finally {
      setOcup(false);
    }
  };
  const voltou = async () => {
    const v = Number(valor.replace(",", "."));
    if (!v || v <= 0) return setErro("Informe o valor da compra.");
    setOcup(true);
    try {
      await col.compras.criar({ cliente_id: c.id, data: hoje(), valor: v, item: c.ultimo_item || "Compra", origem: "depois_da_campanha" });
      await mudarStatus(d, c, "voltou");
      await log("retorno", `${c.nome} voltou e comprou ${dinheiro(v)}`);
      await d.recarregar();
      setAbrir(false);
      setValor("");
      setErro("");
    } catch {
      setErro("Não foi possível salvar. Tente de novo.");
    } finally {
      setOcup(false);
    }
  };

  return (
    <Modal titulo={c.nome} fechar={fechar}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Selo cor={COR_TEMPO[c.faixa_tempo]}>{ROT_TEMPO[c.faixa_tempo]}</Selo>
          <Selo>{ROT_VALOR[c.faixa_valor]}</Selo>
          <Selo cor="azul">{ROT_STATUS[c.status]}</Selo>
          {c.exemplo && <Selo cor="ambar">Exemplo</Selo>}
        </div>
        <Cartao>
          <div className="grid grid-cols-2 gap-2 text-sm lg:grid-cols-3">
            <p><b>Telefone:</b> {c.telefone || "-"}</p>
            <p><b>E-mail:</b> {c.email || "-"}</p>
            <p><b>Origem da lista:</b> {c.origem_da_lista || "-"}</p>
            <p><b>Total gasto:</b> {dinheiro(c.total_gasto)}</p>
            <p><b>Compras:</b> {c.num_compras}</p>
            <p><b>Ciclo:</b> {c.ciclo_dias} dias</p>
            <p><b>Última compra:</b> {dataBR(c.ultima_compra)}</p>
            <p><b>Descansa até:</b> {dataBR(c.descansa_ate)}</p>
            {c.motivo && <p className="col-span-2"><b>Motivo:</b> {c.motivo}</p>}
            {c.observacao && <p className="col-span-2 lg:col-span-3"><b>Observação:</b> {c.observacao}</p>}
          </div>
        </Cartao>
        <div className="flex flex-wrap gap-2">
          <Botao onClick={() => setAbrir(!abrir)} disabled={ocup}>Voltou e comprou</Botao>
          <Botao tipo="sec" onClick={() => marcar("respondeu")} disabled={ocup}>Respondeu</Botao>
          <Botao tipo="sec" onClick={() => marcar("nao_quer", "Disse que não quer")} disabled={ocup}>Não quer</Botao>
          <Botao tipo="perigo" onClick={() => marcar("saiu", "Pediu para sair")} disabled={ocup}>Saiu</Botao>
          <Botao tipo="perigo" onClick={() => marcar("nao_incomodar", "Marcado na ficha")} disabled={ocup}>Não incomodar</Botao>
        </div>
        {abrir && (
          <Cartao className="flex flex-wrap items-end gap-2">
            <div className="w-40">
              <label className="text-xs font-medium text-stone-600">Valor da compra (R$)</label>
              <input className={entrada} inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
            </div>
            <Botao onClick={voltou} disabled={ocup}>Registrar compra</Botao>
          </Cartao>
        )}
        {erro && <p className="text-sm text-rose-700">{erro}</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          <Cartao>
            <h3 className="mb-2 font-semibold">Compras</h3>
            {compras.length === 0 ? <p className="text-sm text-stone-500">Sem compras detalhadas.</p> : compras.map((x) => (
              <p key={x.id} className="flex justify-between border-b border-stone-100 py-1 text-sm"><span>{dataBR(x.data)} · {x.item}</span><span>{dinheiro(x.valor)}</span></p>
            ))}
          </Cartao>
          <Cartao>
            <h3 className="mb-2 font-semibold">Mensagens e respostas</h3>
            {msgs.length + resp.length === 0 && <p className="text-sm text-stone-500">Nada enviado ainda.</p>}
            {msgs.map((m) => <p key={m.id} className="border-b border-stone-100 py-1 text-sm"><Selo>{`Toque ${m.toque} · ${m.status}`}</Selo> {m.texto}</p>)}
            {resp.map((r) => <p key={r.id} className="border-b border-stone-100 py-1 text-sm"><Selo cor="verde">Resposta</Selo> {r.texto}</p>)}
          </Cartao>
        </div>
      </div>
    </Modal>
  );
}
