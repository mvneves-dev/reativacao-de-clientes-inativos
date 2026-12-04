import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Cartao, entrada, Selo, Titulo, Vazio, COR_TEMPO } from "../components/Ui";
import Ficha from "./Ficha";
import { dataBR, dinheiro, ROT_STATUS, ROT_TEMPO, ROT_VALOR } from "../lib/calculo";
import type { Dados } from "../lib/dados";

export default function Clientes({ d }: { d: Dados }) {
  const [q, setQ] = useState("");
  const [ft, setFt] = useState("");
  const [fv, setFv] = useState("");
  const [st, setSt] = useState("");
  const [item, setItem] = useState("");
  const [dias, setDias] = useState("");
  const [aberto, setAberto] = useState<string | null>(null);
  const itens = useMemo(() => [...new Set(d.clientes.map((c) => c.ultimo_item).filter(Boolean))].sort() as string[], [d.clientes]);
  const lista = d.clientes.filter(
    (c) =>
      (!q || (c.nome + (c.telefone || "") + (c.email || "")).toLowerCase().includes(q.toLowerCase())) &&
      (!ft || c.faixa_tempo === ft) &&
      (!fv || c.faixa_valor === fv) &&
      (!st || c.status === st) &&
      (!item || c.ultimo_item === item) &&
      (!dias || c.dias_sem_comprar >= Number(dias))
  );
  const cliente = d.clientes.find((c) => c.id === aberto);
  return (
    <>
      <Titulo titulo="Clientes" texto={`${lista.length} de ${d.clientes.length} clientes.`} />
      <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-6">
        <div className="relative col-span-2 lg:col-span-2">
          <Search size={16} className="absolute left-3 top-3.5 text-stone-400" />
          <input className={`${entrada} pl-9`} placeholder="Buscar por nome, telefone ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={entrada} value={ft} onChange={(e) => setFt(e.target.value)}>
          <option value="">Todo tempo</option>
          {Object.entries(ROT_TEMPO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={entrada} value={fv} onChange={(e) => setFv(e.target.value)}>
          <option value="">Todo valor</option>
          {Object.entries(ROT_VALOR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={entrada} value={st} onChange={(e) => setSt(e.target.value)}>
          <option value="">Todo status</option>
          {Object.entries(ROT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={entrada} value={item} onChange={(e) => setItem(e.target.value)}>
          <option value="">Todo item</option>
          {itens.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
        <input className={entrada} type="number" min={0} placeholder="Dias sem comprar (mín.)" value={dias} onChange={(e) => setDias(e.target.value)} />
      </div>
      {lista.length === 0 ? (
        <Vazio titulo="Nenhum cliente encontrado" texto="Mude a busca ou os filtros. Se a base está vazia, use Importar." />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-stone-200 bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-xs uppercase text-stone-600">
                <tr>
                  {["Cliente", "Último item", "Última compra", "Dias", "Tempo", "Valor", "Total gasto", "Status"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {lista.map((c) => (
                  <tr key={c.id} onClick={() => setAberto(c.id)} className="cursor-pointer hover:bg-teal-50">
                    <td className="px-3 py-2 font-medium">{c.nome}</td>
                    <td className="px-3 py-2">{c.ultimo_item}</td>
                    <td className="px-3 py-2">{dataBR(c.ultima_compra)}</td>
                    <td className="px-3 py-2">{c.dias_sem_comprar}</td>
                    <td className="px-3 py-2"><Selo cor={COR_TEMPO[c.faixa_tempo]}>{ROT_TEMPO[c.faixa_tempo]}</Selo></td>
                    <td className="px-3 py-2">{ROT_VALOR[c.faixa_valor]}</td>
                    <td className="px-3 py-2">{dinheiro(c.total_gasto)}</td>
                    <td className="px-3 py-2">{ROT_STATUS[c.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2 lg:hidden">
            {lista.map((c) => (
              <button key={c.id} type="button" onClick={() => setAberto(c.id)} className="block w-full text-left">
                <Cartao>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{c.nome}</span>
                    <Selo cor={COR_TEMPO[c.faixa_tempo]}>{ROT_TEMPO[c.faixa_tempo]}</Selo>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">{c.ultimo_item} · {c.dias_sem_comprar} dias · {dinheiro(c.total_gasto)} · {ROT_STATUS[c.status]}</p>
                </Cartao>
              </button>
            ))}
          </div>
        </>
      )}
      {cliente && <Ficha c={cliente} d={d} fechar={() => setAberto(null)} />}
    </>
  );
}
