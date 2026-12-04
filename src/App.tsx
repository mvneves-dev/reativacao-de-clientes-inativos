import { useEffect, useRef, useState } from "react";
import { BarChart3, CalendarCheck, CheckCircle2, HelpCircle, LayoutGrid, Megaphone, MessageCircle, MoreHorizontal, Settings, Upload, Users } from "lucide-react";
import { useDados } from "./lib/dados";
import { apagarExemplo, carregarExemplo } from "./lib/exemplo";
import { Botao } from "./components/Ui";
import Mapa from "./telas/Mapa";
import Clientes from "./telas/Clientes";
import Importar from "./telas/Importar";
import Campanhas from "./telas/Campanhas";
import Aprovar from "./telas/Aprovar";
import Hoje from "./telas/Hoje";
import Conversas from "./telas/Conversas";
import Resultados from "./telas/Resultados";
import Config from "./telas/Config";
import Ajuda from "./telas/Ajuda";

const NAV = [
  { id: "mapa", nome: "Mapa", i: LayoutGrid },
  { id: "clientes", nome: "Clientes", i: Users },
  { id: "importar", nome: "Importar", i: Upload },
  { id: "campanhas", nome: "Campanhas", i: Megaphone },
  { id: "aprovar", nome: "Aprovar", i: CheckCircle2 },
  { id: "hoje", nome: "Hoje", i: CalendarCheck },
  { id: "conversas", nome: "Conversas", i: MessageCircle },
  { id: "resultados", nome: "Resultados", i: BarChart3 },
  { id: "config", nome: "Configurações", i: Settings },
  { id: "ajuda", nome: "Ajuda", i: HelpCircle },
];
const PRINCIPAIS = ["mapa", "clientes", "aprovar", "hoje"];

export default function App() {
  const d = useDados();
  const [tela, setTela] = useState("mapa");
  const [preset, setPreset] = useState<{ t: string; v: string } | undefined>();
  const [mais, setMais] = useState(false);
  const [apagando, setApagando] = useState(false);
  const tentou = useRef(false);

  useEffect(() => {
    if (!d.carregando && !d.erro && d.cfg.id && d.clientes.length === 0 && !d.cfg.exemplo_carregado && !tentou.current) {
      tentou.current = true;
      carregarExemplo(d);
    }
  }, [d.carregando, d.erro, d.cfg, d.clientes.length]);

  const ir = (t: string, p?: { t: string; v: string }) => {
    setPreset(p);
    setTela(t);
    setMais(false);
    window.scrollTo(0, 0);
  };

  if (d.carregando) return <div className="flex min-h-screen items-center justify-center bg-stone-50 text-stone-600">Carregando seus clientes...</div>;
  if (d.erro)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-stone-50 p-6 text-center">
        <p className="text-stone-800">{d.erro}</p>
        <Botao onClick={d.recarregar}>Tentar de novo</Botao>
      </div>
    );

  const temExemplo = d.clientes.some((c) => c.exemplo);
  const Item = ({ n, mobile }: { n: (typeof NAV)[number]; mobile?: boolean }) => {
    const ativo = tela === n.id;
    return mobile ? (
      <button type="button" onClick={() => ir(n.id)} className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${ativo ? "font-semibold text-teal-700" : "text-stone-600"}`}>
        <n.i size={20} />
        {n.nome}
      </button>
    ) : (
      <button type="button" onClick={() => ir(n.id)} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm ${ativo ? "bg-teal-700 font-medium text-white" : "text-stone-700 hover:bg-stone-200"}`}>
        <n.i size={18} />
        {n.nome}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-stone-200 bg-white p-4 lg:flex">
        <div className="mb-6 px-1">
          <p className="text-lg font-bold text-teal-800">Reativação de Clientes</p>
          <p className="text-xs text-stone-500">{d.cfg.empresa}</p>
        </div>
        <nav className="space-y-1">{NAV.map((n) => <Item key={n.id} n={n} />)}</nav>
      </aside>

      <main className="px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 lg:pb-8 lg:pl-64 lg:pr-8 lg:pt-6">
        {temExemplo && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <span>Dados de exemplo (salão de beleza). Nada é enviado para clientes de exemplo.</span>
            <Botao tipo="sec" disabled={apagando} onClick={async () => { setApagando(true); await apagarExemplo(d); setApagando(false); }}>{apagando ? "Apagando..." : "Apagar exemplo"}</Botao>
          </div>
        )}
        <div className="mx-auto max-w-6xl">
          {tela === "mapa" && <Mapa d={d} ir={ir} />}
          {tela === "clientes" && <Clientes d={d} />}
          {tela === "importar" && <Importar d={d} />}
          {tela === "campanhas" && <Campanhas key={preset ? `${preset.t}${preset.v}` : "x"} d={d} preset={preset} ir={ir} />}
          {tela === "aprovar" && <Aprovar d={d} ir={ir} />}
          {tela === "hoje" && <Hoje d={d} ir={ir} />}
          {tela === "conversas" && <Conversas d={d} />}
          {tela === "resultados" && <Resultados d={d} />}
          {tela === "config" && <Config d={d} />}
          {tela === "ajuda" && <Ajuda />}
        </div>
      </main>

      {mais && (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMais(false)}>
          <div className="absolute inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] max-h-[calc(100dvh-4rem-env(safe-area-inset-bottom))] overflow-y-auto grid grid-cols-3 gap-2 rounded-t-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            {NAV.filter((n) => !PRINCIPAIS.includes(n.id)).map((n) => (
              <button key={n.id} type="button" onClick={() => ir(n.id)} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg bg-stone-100 text-xs">
                <n.i size={20} />
                {n.nome}
              </button>
            ))}
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)] z-40 flex border-t border-stone-200 bg-white lg:hidden">
        {NAV.filter((n) => PRINCIPAIS.includes(n.id)).map((n) => <Item key={n.id} n={n} mobile />)}
        <button type="button" aria-expanded={mais} aria-label="Mais telas" onClick={() => setMais(!mais)} className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-stone-600">
          <MoreHorizontal size={20} />
          Mais
        </button>
      </nav>
    </div>
  );
}
