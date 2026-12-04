import { Cartao, Titulo, Vazio } from "../components/Ui";
import type { Dados } from "../lib/dados";
import { dinheiro, ROT_TEMPO, somar } from "../lib/calculo";

type Linha = { rotulo: string; env: number; resp: number; volt: number; comp: number; saiu: number };

export default function Resultados({ d }: { d: Dados }) {
  const medir = (rotulo: string, ids: Set<string>): Linha => ({
    rotulo,
    env: d.mensagens.filter((m) => m.status === "enviada" && ids.has(m.cliente_id)).length,
    resp: new Set(d.recebidas.filter((r) => ids.has(r.cliente_id)).map((r) => r.cliente_id)).size,
    volt: d.clientes.filter((c) => ids.has(c.id) && c.status === "voltou").length,
    comp: somar(d.compras.filter((x) => x.origem === "depois_da_campanha" && ids.has(x.cliente_id)).map((x) => x.valor)),
    saiu: d.clientes.filter((c) => ids.has(c.id) && c.status === "saiu").length,
  });
  const porCamp = d.campanhas.map((c) => medir(c.nome, new Set(d.mensagens.filter((m) => m.campanha_id === c.id).map((m) => m.cliente_id))));
  const comMsg = new Set(d.mensagens.map((m) => m.cliente_id));
  const porFaixa = (Object.keys(ROT_TEMPO) as (keyof typeof ROT_TEMPO)[]).map((f) => medir(ROT_TEMPO[f], new Set(d.clientes.filter((c) => comMsg.has(c.id) && c.faixa_tempo === f).map((c) => c.id))));
  const Tabela = ({ titulo, linhas }: { titulo: string; linhas: Linha[] }) => (
    <Cartao>
      <h2 className="mb-2 font-semibold">{titulo}</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="text-xs uppercase text-stone-600">
            <tr>{["", "Enviadas", "Respostas", "Voltaram", "Compraram desde a volta", "Saídas"].map((h) => <th key={h} className="px-2 py-2 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {linhas.map((l) => (
              <tr key={l.rotulo}>
                <td className="px-2 py-2 font-medium">{l.rotulo}</td><td className="px-2 py-2">{l.env}</td><td className="px-2 py-2">{l.resp}</td>
                <td className="px-2 py-2">{l.volt}</td><td className="px-2 py-2">{dinheiro(l.comp)}</td><td className="px-2 py-2">{l.saiu}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Cartao>
  );
  return (
    <>
      <Titulo titulo="Resultados" texto="Quem recebeu, quem respondeu, quem voltou a comprar e quanto isso rendeu." />
      {d.campanhas.length === 0 ? (
        <Vazio titulo="Ainda sem resultados" texto="Os números aparecem depois que você criar campanhas e enviar as primeiras mensagens." />
      ) : (
        <div className="space-y-4">
          <Tabela titulo="Por campanha" linhas={porCamp} />
          <Tabela titulo="Por faixa de tempo" linhas={porFaixa} />
        </div>
      )}
    </>
  );
}
