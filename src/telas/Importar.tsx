import { useState } from "react";
import { Upload } from "lucide-react";
import { Aviso, Botao, Campo, Cartao, entrada, Titulo } from "../components/Ui";
import { parseCSV } from "../lib/csv";
import { analisar, salvar } from "../lib/importar";
import type { Analise } from "../lib/importar";
import type { Dados } from "../lib/dados";

const V: [string, string][] = [["nome", "Nome"], ["telefone", "Telefone"], ["email", "E-mail"], ["data", "Data da compra"], ["valor", "Valor"], ["item", "Item ou serviço"]];
const C: [string, string][] = [["nome", "Nome"], ["telefone", "Telefone"], ["email", "E-mail"], ["data", "Última compra"], ["valor", "Total gasto"], ["num", "Número de compras"], ["item", "Último item"]];
const DICAS: Record<string, RegExp> = { nome: /nome|cliente/, telefone: /tel|fone|whats|celular/, email: /mail/, data: /data|ultima/, valor: /valor|total|gasto/, item: /item|servi|produto|descri/, num: /num|qtd|quant|compras/ };
const limpa = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function Importar({ d }: { d: Dados }) {
  const [texto, setTexto] = useState("");
  const [porCliente, setPorCliente] = useState(false);
  const [origem, setOrigem] = useState("");
  const [rows, setRows] = useState<string[][]>([]);
  const [mapa, setMapa] = useState<Record<string, number>>({});
  const [prev, setPrev] = useState<Analise | null>(null);
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");
  const [ocup, setOcup] = useState(false);
  const campos = porCliente ? C : V;

  const ler = (t: string) => {
    setTexto(t);
    setPrev(null);
    setMsg("");
    const r = parseCSV(t);
    setRows(r);
    if (r.length > 1) {
      const m: Record<string, number> = {};
      campos.forEach(([k]) => (m[k] = r[0].findIndex((h) => DICAS[k].test(limpa(h)))));
      setMapa(m);
    }
  };
  const arquivo = async (f?: File) => {
    if (f) ler(await f.text());
  };
  const gerarPrevia = () => {
    setErro("");
    if (!origem.trim()) return setErro("Diga de onde veio a lista (ex.: sistema do caixa).");
    if (mapa.data === undefined || mapa.data < 0) return setErro("Escolha a coluna da data da compra.");
    if ((mapa.telefone ?? -1) < 0 && (mapa.email ?? -1) < 0) return setErro("Escolha a coluna de telefone ou de e-mail.");
    setPrev(analisar(rows.slice(1), mapa));
  };
  const gravar = async () => {
    if (!prev) return;
    setOcup(true);
    try {
      const r = await salvar(d, prev.validos, porCliente, origem.trim());
      setMsg(`Pronto: ${r.novos} clientes novos, ${r.atualizados} atualizados, ${r.compras} compras gravadas e ${r.voltaram} marcados como voltou.`);
      setPrev(null);
      setRows([]);
      setTexto("");
    } catch {
      setErro("Não foi possível salvar a lista. Tente de novo.");
    } finally {
      setOcup(false);
    }
  };
  const cab = rows[0] || [];
  return (
    <>
      <Titulo titulo="Importar" texto="Só entra quem já comprou: toda linha precisa de pelo menos uma compra com data. Reimportar atualiza sem duplicar." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Cartao className="space-y-3">
          <Campo rotulo="De onde veio esta lista?" dica="Fica gravado em cada cliente.">
            <input className={entrada} value={origem} onChange={(e) => setOrigem(e.target.value)} placeholder="Ex.: sistema do caixa" />
          </Campo>
          <Campo rotulo="Formato da planilha">
            <select className={entrada} value={porCliente ? "c" : "v"} onChange={(e) => { setPorCliente(e.target.value === "c"); setPrev(null); setRows([]); setTexto(""); }}>
              <option value="v">Uma linha por venda</option>
              <option value="c">Uma linha por cliente</option>
            </select>
          </Campo>
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-teal-600 bg-teal-50 px-3 text-sm font-medium text-teal-800">
            <Upload size={16} /> Escolher arquivo CSV
            <input type="file" accept=".csv,.txt,text/csv" className="hidden" onChange={(e) => arquivo(e.target.files?.[0])} />
          </label>
          <Campo rotulo="Ou cole as linhas aqui (pode copiar direto do Excel)">
            <textarea className={`${entrada} py-2 font-mono text-xs`} rows={5} value={texto} onChange={(e) => ler(e.target.value)} />
          </Campo>
          <Aviso cor="azul">Arquivo Excel: abra no Excel e use Salvar como, CSV. Primeira linha com os nomes das colunas.</Aviso>
        </Cartao>
        <Cartao className="space-y-3">
          <h2 className="font-semibold">Ligar as colunas</h2>
          {rows.length < 2 ? (
            <p className="text-sm text-stone-600">Escolha um arquivo ou cole os dados para ligar as colunas da planilha aos campos.</p>
          ) : (
            <>
              <p className="text-xs text-stone-500">{rows.length - 1} linhas lidas. Confira se cada campo está ligado à coluna certa.</p>
              <div className="grid grid-cols-2 gap-2">
                {campos.map(([k, r]) => (
                  <Campo key={k} rotulo={r}>
                    <select className={entrada} value={mapa[k] ?? -1} onChange={(e) => { setMapa({ ...mapa, [k]: Number(e.target.value) }); setPrev(null); }}>
                      <option value={-1}>(não tem)</option>
                      {cab.map((h, i) => <option key={i} value={i}>{h}</option>)}
                    </select>
                  </Campo>
                ))}
              </div>
              <Botao onClick={gerarPrevia}>Ver prévia</Botao>
            </>
          )}
          {erro && <p className="text-sm text-rose-700">{erro}</p>}
        </Cartao>
      </div>
      {prev && (
        <Cartao className="mt-4 space-y-3">
          <h2 className="font-semibold">Prévia antes de salvar</h2>
          <div className="grid grid-cols-2 gap-2 text-sm lg:grid-cols-6">
            {([["Linhas lidas", prev.lidas], ["Clientes únicos", prev.unicos], ["Telefones inválidos", prev.telInvalidos], ["Sem compra (recusadas)", prev.semCompra], ["Data no futuro (recusadas)", prev.futuras], ["Sem telefone e e-mail", prev.semContato]] as [string, number][]).map(([r, v]) => (
              <div key={r} className="rounded-lg bg-stone-100 p-3"><p className="text-lg font-semibold">{v}</p><p className="text-xs text-stone-600">{r}</p></div>
            ))}
          </div>
          <p className="text-xs text-stone-500">Cliente com telefone inválido entra só se tiver e-mail, mas não recebe WhatsApp. Quem já saiu ou está em não incomodar continua fora.</p>
          <Botao onClick={gravar} disabled={ocup || prev.validos.length === 0}>{ocup ? "Salvando..." : `Salvar ${prev.unicos} clientes`}</Botao>
        </Cartao>
      )}
      {msg && <div className="mt-4"><Aviso cor="azul">{msg}</Aviso></div>}
    </>
  );
}
