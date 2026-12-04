import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Aviso, Botao, Campo, Cartao, entrada, Selo, Titulo, Vazio } from "../components/Ui";
import { col } from "../lib/dados";
import type { Dados } from "../lib/dados";
import { log, mudarStatus } from "../lib/acoes";
import { classificar, respostaSugerida, ROT_CLASSE } from "../lib/mensagens";
import type { Recebida } from "../lib/tipos";

function Item({ r, d }: { r: Recebida; d: Dados }) {
  const c = d.clientes.find((x) => x.id === r.cliente_id);
  const [txt, setTxt] = useState(r.resposta_sugerida);
  const [erro, setErro] = useState("");
  const [ocup, setOcup] = useState(false);
  if (!c) return null;
  const urgente = r.classificacao === "quer_voltar" || r.classificacao === "reclamacao";
  const tratar = async () => {
    setOcup(true); setErro("");
    try { await col.recebidas.atualizar(r.id, { tratada: true }); await d.recarregar(); }
    catch { setErro("Não consegui salvar. A conversa continua pendente; tente de novo."); }
    finally { setOcup(false); }
  };
  return (
    <Cartao className={urgente && !r.tratada ? "ring-2 ring-amber-400" : ""}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="font-semibold">{c.nome}</span>
        <Selo cor={urgente ? "ambar" : "cinza"}>{ROT_CLASSE[r.classificacao]}</Selo>
        {r.tratada && <Selo cor="verde">Tratada</Selo>}
        <span className="text-xs text-stone-500">Último item: {c.ultimo_item}</span>
      </div>
      <p className="rounded-lg bg-stone-100 p-3 text-sm">"{r.texto}"</p>
      {r.classificacao !== "sair" && (
        <>
          <textarea className={`${entrada} mt-2 py-2`} rows={3} value={txt} onChange={(e) => setTxt(e.target.value)} />
          <div className="mt-2 flex flex-wrap gap-2">
            {c.exemplo || !c.telefone ? (
              <Botao disabled tipo="sec">{c.exemplo ? "Exemplo: não envia" : "Sem telefone"}</Botao>
            ) : (
              <Botao onClick={() => { window.open(`https://wa.me/${c.telefone}?text=${encodeURIComponent(txt)}`, "_blank", "noopener,noreferrer"); }}>
                <MessageCircle size={16} /> Abrir resposta no WhatsApp
              </Botao>
            )}
            {!r.tratada && <Botao tipo="sec" disabled={ocup} onClick={tratar}>Marcar como tratada</Botao>}
          </div>
        </>
      )}
      {erro && <p role="alert" className="text-sm text-rose-700">{erro}</p>}
    </Cartao>
  );
}

export default function Conversas({ d }: { d: Dados }) {
  const [cid, setCid] = useState("");
  const [txt, setTxt] = useState("");
  const [erro, setErro] = useState("");
  const [ocup, setOcup] = useState(false);
  const registrar = async () => {
    const c = d.clientes.find((x) => x.id === cid);
    if (!c || !txt.trim()) return setErro("Escolha o cliente e cole o que ele respondeu.");
    setOcup(true);
    try {
      const classe = classificar(txt);
      await col.recebidas.criar({ cliente_id: c.id, texto: txt.trim(), recebida_em: new Date().toISOString(), classificacao: classe, resposta_sugerida: respostaSugerida(classe, c.nome), tratada: classe === "sair" });
      await mudarStatus(d, c, classe === "sair" ? "saiu" : classe === "nao_quer" ? "nao_quer" : "respondeu", classe === "sair" ? "Pediu para sair" : undefined);
      await log("resposta", `${c.nome}: ${classe}`);
      setTxt("");
      setCid("");
      setErro("");
      await d.recarregar();
    } catch {
      setErro("Não foi possível registrar. Tente de novo.");
    } finally {
      setOcup(false);
    }
  };
  const lista = [...d.recebidas].sort((a, b) => Number(a.tratada) - Number(b.tratada));
  return (
    <>
      <Titulo titulo="Conversas" texto="Registre as respostas que chegam no seu WhatsApp. O sistema classifica, para a sequência e sugere o que responder." />
      <div className="mb-4"><Aviso>As respostas não chegam sozinhas aqui: você cola o que o cliente escreveu. O aviso ao dono também não é automático, por isso respostas de quem quer voltar ou reclamou ficam destacadas. Nada é respondido sem você. Fora das 24h da última mensagem do cliente, o WhatsApp oficial só aceita modelo aprovado.</Aviso></div>
      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <Cartao className="space-y-3 self-start">
          <h2 className="font-semibold">Registrar resposta</h2>
          <Campo rotulo="Cliente">
            <select className={entrada} value={cid} onChange={(e) => setCid(e.target.value)}>
              <option value="">Escolha</option>
              {d.clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="O que ele respondeu"><textarea className={`${entrada} py-2`} rows={3} value={txt} onChange={(e) => setTxt(e.target.value)} /></Campo>
          {erro && <p className="text-sm text-rose-700">{erro}</p>}
          <Botao onClick={registrar} disabled={ocup} className="w-full">Registrar</Botao>
          <p className="text-xs text-stone-500">"SAIR", "pare" e "não quero mais" marcam o cliente como saiu na hora.</p>
        </Cartao>
        <div className="space-y-3">
          {lista.length === 0 ? <Vazio titulo="Nenhuma resposta ainda" texto="Quando um cliente responder no WhatsApp, registre aqui para a sequência parar e a resposta sugerida aparecer." /> : lista.map((r) => <Item key={r.id} r={r} d={d} />)}
        </div>
      </div>
    </>
  );
}
