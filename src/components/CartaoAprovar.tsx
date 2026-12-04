import { useState } from "react";
import { reescrever } from "../lib/ia";
import { Check, ListChecks, Pencil, RefreshCw, SkipForward, BellOff } from "lucide-react";
import { Botao, Cartao, entrada, Selo, COR_TEMPO } from "./Ui";
import { col, lote } from "../lib/dados";
import type { Dados } from "../lib/dados";
import { log, mudarStatus } from "../lib/acoes";
import { gerar } from "../lib/mensagens";
import { dinheiro, ROT_TEMPO, ROT_VALOR } from "../lib/calculo";
import type { Mensagem } from "../lib/tipos";

const ROT_TIPO: Record<string, string> = { rotina: "Rotina", novidade: "Novidade", atencao_especial: "AtenÃ§Ã£o especial", porta_aberta: "Porta aberta" };

export function CartaoAprovar({ m, d, sel, alterna }: { m: Mensagem; d: Dados; sel: boolean; alterna: () => void }) {
  const c = d.clientes.find((x) => x.id === m.cliente_id);
  const [edit, setEdit] = useState(false);
  const [txt, setTxt] = useState(m.texto);
  const [v, setV] = useState(0);
  const [ocup, setOcup] = useState(false);
  const [erro, setErro] = useState("");
  if (!c) return null;
  const run = async (f: () => Promise<unknown>) => {
    setOcup(true); setErro("");
    try {
      await f();
      await d.recarregar();
    } catch { setErro("NÃ£o consegui concluir. Seu texto continua aqui. Confira a configuração ou tente salvar de novo."); } finally {
      setOcup(false);
    }
  };
  const outras = d.mensagens.filter((x) => x.cliente_id === m.cliente_id && x.campanha_id === m.campanha_id && x.status === "sugerida" && x.id !== m.id);
  const aprovar = () =>
    run(async () => {
      await col.mensagens.atualizar(m.id, { status: "aprovada", texto: txt, aprovada_por: "VocÃª", personalizada: true });
      await log("aprovacao", `${c.nome}, toque ${m.toque}`);
    });
  const sequencia = () =>
    run(async () => {
      await col.mensagens.atualizar(m.id, { status: "aprovada", texto: txt, aprovada_por: "VocÃª", personalizada: true });
      await lote(outras, (x) => col.mensagens.atualizar(x.id, { status: "aprovada", aprovada_por: "VocÃª" }));
      await log("aprovacao", `${c.nome}, sequÃªncia inteira`);
    });
  const outra = () =>
    run(async () => {
      const g = gerar(c, m.toque, d.cfg, v + 1);
      setV(v + 1);
      if (!g.pular) {
        await col.mensagens.atualizar(m.id, { texto: g.texto, tipo_abordagem: g.tipo, porque: g.porque });
        setTxt(g.texto);
      }
    });
  return (
    <Cartao className={sel ? "ring-2 ring-teal-600" : ""}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={sel} onChange={alterna} className="mt-1 h-5 w-5 accent-teal-700" aria-label="Selecionar" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{c.nome}</span>
            <Selo cor={COR_TEMPO[c.faixa_tempo]}>{ROT_TEMPO[c.faixa_tempo]}</Selo>
            <Selo>{ROT_VALOR[c.faixa_valor]}</Selo>
            <Selo cor="azul">Toque {m.toque}</Selo>
            {c.exemplo && <Selo cor="ambar">Exemplo</Selo>}
          </div>
          <p className="text-xs text-stone-600">
            Ãšltimo item: {c.ultimo_item || "-"} Â· JÃ¡ gastou {dinheiro(c.total_gasto)} Â· {c.dias_sem_comprar} dias sem comprar
          </p>
          {edit ? (
            <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={4} className={`${entrada} py-2`} />
          ) : (
            <p className="rounded-lg bg-stone-100 p-3 text-sm">{txt}</p>
          )}
          <p className="text-xs text-stone-500">
            {ROT_TIPO[m.tipo_abordagem] || m.tipo_abordagem}: {m.porque}
          </p>
          <div className="flex flex-wrap gap-2">
            <Botao tipo="sec" disabled={ocup} onClick={() => run(async () => {
              const g = await reescrever(c, m, d.cfg, txt);
              await col.mensagens.atualizar(m.id, { ...g, status: "sugerida", personalizada: true }); setTxt(g.texto);
            })}>Reescrever com IA</Botao>
            <Botao onClick={aprovar} disabled={ocup}>
              <Check size={16} /> Aprovar
            </Botao>
            {outras.length > 0 && (
              <Botao tipo="sec" onClick={sequencia} disabled={ocup}>
                <ListChecks size={16} /> Aprovar sequÃªncia
              </Botao>
            )}
            <Botao tipo="sec" onClick={() => setEdit(!edit)}>
              <Pencil size={16} /> {edit ? "Pronto" : "Editar"}
            </Botao>
            <Botao tipo="sec" onClick={outra} disabled={ocup}>
              <RefreshCw size={16} /> Escrever de novo
            </Botao>
            <Botao tipo="sec" onClick={() => run(() => col.mensagens.atualizar(m.id, { status: "pulada" }))} disabled={ocup}>
              <SkipForward size={16} /> Pular
            </Botao>
            <Botao tipo="perigo" onClick={() => run(() => mudarStatus(d, c, "nao_incomodar", "Marcado na aprovaÃ§Ã£o"))} disabled={ocup}>
              <BellOff size={16} /> NÃ£o incomodar
            </Botao>
          </div>
          {erro && <p role="alert" className="text-sm text-rose-700">{erro}</p>}
        </div>
      </div>
    </Cartao>
  );
}

