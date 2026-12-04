import { elegiveis } from "../lib/campanha";
import { useState } from "react";
import { lerConfiguracaoCRM, sincronizarClientesCRM } from "../nucleo";
import { Users, TrendingDown, Wallet, Undo2, BadgeDollarSign } from "lucide-react";
import { Botao, Cartao, Selo, Titulo, Vazio, COR_TEMPO } from "../components/Ui";
import { carregarExemplo } from "../lib/exemplo";
import { dataBR, dinheiro, hoje, ROT_TEMPO, ROT_VALOR, somar } from "../lib/calculo";
import type { Dados } from "../lib/dados";
import type { FaixaTempo, FaixaValor } from "../lib/tipos";

const TEMPOS: FaixaTempo[] = ["em_dia", "atrasado", "esfriando", "sumido"];
const VALORES: FaixaValor[] = ["alto", "medio", "baixo"];
const FUNDO: Record<string, string> = { em_dia: "bg-emerald-50 hover:bg-emerald-100", atrasado: "bg-amber-50 hover:bg-amber-100", esfriando: "bg-orange-50 hover:bg-orange-100", sumido: "bg-rose-50 hover:bg-rose-100" };

export default function Mapa({ d, ir }: { d: Dados; ir: (t: string, p?: { t: string; v: string }) => void }) {
  const [sel, setSel] = useState<{ t: FaixaTempo; v: FaixaValor } | null>(null);
  const [somenteElegiveis, setSomenteElegiveis] = useState(false);
  const aptos = new Set(elegiveis(d, "todas", "todas").map(c => c.id));
  const visiveis = somenteElegiveis ? d.clientes.filter(c => aptos.has(c.id)) : d.clientes;
  const [carregando, setCarregando] = useState(false);
  if (d.clientes.length === 0) {
    return (
      <>
        <Titulo titulo="Mapa da base" />
        <Vazio titulo="Sua base ainda estÃ¡ vazia" texto="Importe a lista de quem jÃ¡ comprou, ou veja o sistema funcionando com 40 clientes de exemplo de um salÃ£o.">
          <div className="flex flex-wrap justify-center gap-2">
            <Botao onClick={() => ir("importar")}>Importar minha lista</Botao>
            <Botao tipo="sec" onClick={() => ir("config")}>Configurar integrações</Botao>
            <Botao tipo="sec" disabled={carregando} onClick={async () => { setCarregando(true); await carregarExemplo(d); setCarregando(false); }}>
              {carregando ? "Carregando..." : "Carregar exemplo"}
            </Botao>
          </div>
        </Vazio>
      </>
    );
  }
  const fora = d.clientes.filter((c) => c.faixa_tempo !== "em_dia");
  const dep = d.compras.filter((x) => x.origem === "depois_da_campanha");
  const mes = hoje().slice(0, 7);
  const voltaramMes = new Set(dep.filter((x) => x.data.startsWith(mes)).map((x) => x.cliente_id)).size;
  const kpis = [
    { i: Users, r: "Clientes na base", v: String(d.clientes.length) },
    { i: TrendingDown, r: "Fora do ciclo", v: String(fora.length) },
    { i: Wallet, r: "JÃ¡ gastaram com vocÃª", v: dinheiro(somar(fora.map((c) => c.total_gasto))) },
    { i: Undo2, r: "Voltaram no mÃªs", v: String(voltaramMes) },
    { i: BadgeDollarSign, r: "Compraram desde a volta", v: dinheiro(somar(dep.map((x) => x.valor))) },
  ];
  const doQuadro = sel ? visiveis.filter((c) => c.faixa_tempo === sel.t && c.faixa_valor === sel.v).sort((a, b) => b.total_gasto - a.total_gasto) : [];
  return (
    <>
      <Titulo titulo="Mapa da base" texto="Quem jÃ¡ comprou, separado por tempo sem voltar e por quanto gastou. Toque num quadro para ver a lista." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <Cartao key={k.r}>
            <k.i size={18} className="text-teal-700" />
            <p className="mt-2 text-lg font-semibold lg:text-xl">{k.v}</p>
            <p className="text-xs text-stone-600">{k.r}</p>
          </Cartao>
        ))}
      </div>
      <section className="mb-5 border-y border-stone-200 py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="max-w-2xl"><h2 className="font-semibold">Escolha quem faz sentido chamar agora</h2><p className="mt-1 text-sm text-stone-600">{aptos.size} de {d.clientes.length} clientes podem entrar em revisÃ£o de campanha. SÃ£o considerados telefone, status, pausa de contato e mensagens jÃ¡ em preparaÃ§Ã£o. A revisÃ£o final ainda pode excluir abordagens inadequadas.</p><label className="mt-2 flex min-h-11 items-center gap-2 text-sm font-medium"><input type="checkbox" checked={somenteElegiveis} onChange={e => setSomenteElegiveis(e.target.checked)} className="h-5 w-5" />Mostrar no mapa sÃ³ quem pode entrar em revisÃ£o</label></div><Botao tipo="sec" onClick={() => ir("clientes")}>Revisar minha base</Botao></div></section>
      <Cartao>
        <div className="grid grid-cols-[3.5rem_repeat(4,minmax(0,1fr))] gap-1 sm:gap-2 lg:grid-cols-[6rem_repeat(4,1fr)]">
          <div />
          {TEMPOS.map((t) => (
            <div key={t} className="text-center text-xs font-semibold text-stone-700">{ROT_TEMPO[t]}</div>
          ))}
          {VALORES.map((v) => (
            <div key={v} className="contents">
              <div className="flex items-center text-xs font-semibold text-stone-700">{ROT_VALOR[v]}</div>
              {TEMPOS.map((t) => {
                const lista = visiveis.filter((c) => c.faixa_tempo === t && c.faixa_valor === v);
                const ativo = sel?.t === t && sel?.v === v;
                return (
                  <button key={t} type="button" onClick={() => setSel({ t, v })} className={`min-h-20 min-w-0 rounded-lg px-0.5 py-2 sm:p-2 text-center transition ${FUNDO[t]} ${ativo ? "ring-2 ring-teal-700" : ""}`}>
                    <span className="block text-xl font-semibold">{lista.length}</span>
                    <span className="block break-words text-[11px] leading-tight text-stone-600 lg:text-xs">{dinheiro(somar(lista.map((c) => c.total_gasto)))}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-stone-500">Em cada quadro: quantos clientes e quanto jÃ¡ gastaram na sua empresa. O mapa Ã© recalculado toda vez que vocÃª abre o sistema.</p>
      </Cartao>
      {sel && (
        <Cartao className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{ROT_TEMPO[sel.t]} Â· {ROT_VALOR[sel.v]} ({doQuadro.length})</h2>
            {elegiveis(d, sel.t, sel.v).length > 0 && <Botao onClick={() => ir("campanhas", { t: sel.t, v: sel.v })}>Revisar campanha ({elegiveis(d, sel.t, sel.v).length})</Botao>}
          </div>
          {doQuadro.length === 0 ? (
            <p className="text-sm text-stone-600">NinguÃ©m neste quadro.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {doQuadro.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <p className="font-medium">{c.nome}</p>
                    <p className="text-xs text-stone-600">{c.ultimo_item} Â· Ãºltima compra {dataBR(c.ultima_compra)} Â· {c.dias_sem_comprar} dias</p>
                  </div>
                  <span className="flex items-center gap-2">
                    <Selo cor={COR_TEMPO[c.faixa_tempo]}>{dinheiro(c.total_gasto)}</Selo>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Cartao>
      )}
      <section className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5"><div><h2 className="font-semibold">Sincronizar com CRM</h2><p className="text-sm text-stone-600">Envia a base atual ao webhook configurado. Inclui status de contato e preferências de saída para preservá-los no CRM.</p></div><Botao onClick={async () => { if (!window.confirm(`Enviar ${d.clientes.length} registros ao CRM configurado?`)) return; setCarregando(true); try { window.alert(await sincronizarClientesCRM(lerConfiguracaoCRM(), d.clientes)); } catch (e) { window.alert(e instanceof Error ? e.message : "Falha na sincronização."); } finally { setCarregando(false); } }} disabled={carregando}>{carregando ? "Sincronizando..." : "Confirmar sincronização"}</Botao></section>
    </>
  );
}


