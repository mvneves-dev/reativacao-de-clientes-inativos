import { useState } from "react";
import { Botao, Titulo, Vazio, Aviso } from "../components/Ui";
import { CartaoAprovar } from "../components/CartaoAprovar";
import { col, lote } from "../lib/dados";
import type { Dados } from "../lib/dados";
import { log } from "../lib/acoes";

export default function Aprovar({ d, ir }: { d: Dados; ir: (t: string) => void }) {
  const [sel, setSel] = useState<string[]>([]);
  const [ocup, setOcup] = useState(false);
  const sug = d.mensagens.filter((m) => m.status === "sugerida");
  const pend = sug
    .filter((m) => m.toque === 1 || !d.mensagens.some((x) => x.campanha_id === m.campanha_id && x.cliente_id === m.cliente_id && x.toque === m.toque - 1 && x.status === "sugerida"))
    .sort((a, b) => a.toque - b.toque);
  const alterna = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const lotear = async () => {
    setOcup(true);
    try {
      await lote(sel, (id) => col.mensagens.atualizar(id, { status: "aprovada", aprovada_por: "Você" }));
      await log("aprovacao", `Lote de ${sel.length} mensagens`);
      setSel([]);
      await d.recarregar();
    } finally {
      setOcup(false);
    }
  };
  return (
    <>
      <Titulo titulo="Aprovar" texto="Nenhuma mensagem sai sem a sua aprovação. Leia, edite se quiser e aprove uma a uma ou em lote." />
      {pend.length === 0 ? (
        <Vazio titulo="Nada esperando aprovação" texto="Crie uma campanha e as mensagens aparecem aqui para você ler antes de qualquer envio.">
          <Botao onClick={() => ir("campanhas")}>Ir para Campanhas</Botao>
        </Vazio>
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-1 mb-3 flex flex-wrap items-center gap-2 bg-stone-50/95 px-1 py-2 backdrop-blur">
            <Botao tipo="sec" onClick={() => setSel(sel.length === pend.length ? [] : pend.map((m) => m.id))}>{sel.length === pend.length ? "Limpar seleção" : "Selecionar todas"}</Botao>
            <Botao onClick={lotear} disabled={sel.length === 0 || ocup}>Aprovar {sel.length > 0 ? `${sel.length} selecionadas` : "em lote"}</Botao>
            <span className="text-sm text-stone-600">{pend.length} para revisar</span>
          </div>
          <div className="mb-3"><Aviso cor="azul">"Aprovar sequência" aprova também os toques 2 e 3 do cliente. Eles só saem se ele não responder nem comprar.</Aviso></div>
          <div className="grid gap-3 xl:grid-cols-2">
            {pend.map((m) => <CartaoAprovar key={m.id} m={m} d={d} sel={sel.includes(m.id)} alterna={() => alterna(m.id)} />)}
          </div>
        </>
      )}
    </>
  );
}
