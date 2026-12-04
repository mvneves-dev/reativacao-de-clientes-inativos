import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Aviso, Botao, Campo, Cartao, entrada, Titulo } from "../components/Ui";
import { col } from "../lib/dados";
import type { Dados } from "../lib/dados";
import type { Config as Cfg } from "../lib/tipos";
import { lerConfiguracaoCRM, lerConfiguracaoIA, salvarConfiguracaoCRM, salvarConfiguracaoIA, testarConfiguracaoCRM, testarConfiguracaoIA } from "../nucleo";

export default function Config({ d }: { d: Dados }) {
  const [f, setF] = useState<Cfg>(d.cfg);
  const [ok, setOk] = useState("");
  const [erro, setErro] = useState("");
  const [ocup, setOcup] = useState(false);
  const [api, setApi] = useState(lerConfiguracaoIA);
  const [crm, setCrm] = useState(lerConfiguracaoCRM);
  const [integracaoMsg, setIntegracaoMsg] = useState("");
  const [integracaoErro, setIntegracaoErro] = useState("");
  const [testando, setTestando] = useState(false);
  const set = (p: Partial<Cfg>) => setF({ ...f, ...p });
  const salvar = async () => {
    if (!f.empresa.trim()) return setErro("Informe o nome da empresa.");
    setOcup(true);
    try {
      await col.config.atualizar(f.id, {
        empresa: f.empresa.trim(),
        ciclo_padrao: Math.max(1, f.ciclo_padrao),
        ciclos_item: f.ciclos_item.filter((x) => x.item.trim()),
        mudou: f.mudou,
        oferecer: f.oferecer,
        nunca: f.nunca,
        limite_dia: Math.min(20, Math.max(1, f.limite_dia)),
      });
      await d.recarregar();
      setErro("");
      setOk("Configurações salvas.");
    } catch {
      setErro("Não foi possível salvar.");
    } finally {
      setOcup(false);
    }
  };
  const mudaItem = (i: number, p: Partial<{ item: string; dias: number }>) => set({ ciclos_item: f.ciclos_item.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const testar = async (acao: () => Promise<string>) => {
    setTestando(true); setIntegracaoErro(""); setIntegracaoMsg("");
    try { setIntegracaoMsg(await acao()); } catch (e) { setIntegracaoErro(e instanceof Error ? e.message : "Falha no teste de integração."); }
    finally { setTestando(false); }
  };
  return (
    <>
      <Titulo titulo="Configurações" texto="Os textos daqui são a única fonte das mensagens: o sistema não inventa preço, desconto ou promoção." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Cartao className="space-y-3">
          <h2 className="font-semibold">Empresa e ciclos</h2>
          <Campo rotulo="Nome da empresa (aparece nas mensagens)"><input className={entrada} value={f.empresa} onChange={(e) => set({ empresa: e.target.value })} /></Campo>
          <Campo rotulo="Ciclo padrão (dias entre uma compra e outra)"><input className={entrada} type="number" min={1} value={f.ciclo_padrao} onChange={(e) => set({ ciclo_padrao: Number(e.target.value) })} /></Campo>
          <p className="text-xs font-medium text-stone-600">Ciclo por item (vale para quem tem só uma compra)</p>
          {f.ciclos_item.map((x, i) => (
            <div key={i} className="flex gap-2">
              <input className={entrada} placeholder="Item" value={x.item} onChange={(e) => mudaItem(i, { item: e.target.value })} />
              <input className={`${entrada} w-24`} type="number" min={1} value={x.dias} onChange={(e) => mudaItem(i, { dias: Number(e.target.value) })} />
              <button type="button" aria-label="Remover" onClick={() => set({ ciclos_item: f.ciclos_item.filter((_, k) => k !== i) })} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-300 text-rose-700"><Trash2 size={16} /></button>
            </div>
          ))}
          <Botao tipo="sec" onClick={() => set({ ciclos_item: [...f.ciclos_item, { item: "", dias: 30 }] })}><Plus size={16} /> Adicionar item</Botao>
        </Cartao>
        <Cartao className="space-y-3">
          <h2 className="font-semibold">Textos da empresa</h2>
          <Campo rotulo="O que mudou na empresa" dica="Usado nas mensagens de novidade. Vazio = sem novidade."><textarea className={`${entrada} py-2`} rows={2} value={f.mudou} onChange={(e) => set({ mudou: e.target.value })} /></Campo>
          <Campo rotulo="O que pode oferecer" dica="Sua anotação para editar mensagens. O sistema não coloca preço ou desconto sozinho."><textarea className={`${entrada} py-2`} rows={2} value={f.oferecer} onChange={(e) => set({ oferecer: e.target.value })} /></Campo>
          <Campo rotulo="O que nunca prometer"><textarea className={`${entrada} py-2`} rows={2} value={f.nunca} onChange={(e) => set({ nunca: e.target.value })} /></Campo>
          <Campo rotulo="Limite de envios por dia (máximo 20 no um por um)"><input className={entrada} type="number" min={1} max={20} value={f.limite_dia} onChange={(e) => set({ limite_dia: Number(e.target.value) })} /></Campo>
          <p className="text-sm text-stone-700"><b>Horários:</b> segunda a sexta, 9h às 19h; sábado, 9h às 13h (Brasília). Fixos, não mudam.</p>
        </Cartao>
      </div>
      <Cartao className="mt-4 space-y-2">
        <h2 className="font-semibold">Modelo para cadastrar na Meta (se um dia usar a API oficial)</h2>
        <p className="rounded-lg bg-stone-100 p-3 text-sm">Oi, {"{{1}}"}, aqui é da {f.empresa}. {"{{2}}"} Se não quiser mais receber, responda SAIR.</p>
        <Aviso>A API oficial e o envio por e-mail precisam de um servidor e não funcionam dentro deste sistema. Aqui o envio é um por um.</Aviso>
      </Cartao>
      <Cartao className="mt-4 space-y-4">
        <div><h2 className="font-semibold">Integrações</h2><p className="text-sm text-stone-600">As credenciais são salvas neste navegador. Endpoints precisam permitir CORS para esta origem.</p></div>
        <div className="grid gap-3 md:grid-cols-3">
          <Campo rotulo="API Key"><input className={entrada} type="password" autoComplete="off" value={api.apiKey} onChange={e => setApi({ ...api, apiKey: e.target.value })} /></Campo>
          <Campo rotulo="URL base (Chat Completions)"><input className={entrada} value={api.baseUrl} onChange={e => setApi({ ...api, baseUrl: e.target.value })} placeholder="https://api.openai.com/v1" /></Campo>
          <Campo rotulo="Modelo"><input className={entrada} value={api.model} onChange={e => setApi({ ...api, model: e.target.value })} placeholder="gpt-4o-mini" /></Campo>
        </div>
        <Botao tipo="sec" disabled={testando} onClick={() => testar(() => testarConfiguracaoIA(api))}>Testar API de IA</Botao>
        <div className="grid gap-3 md:grid-cols-2">
          <Campo rotulo="Endpoint webhook CRM"><input className={entrada} value={crm.endpoint} onChange={e => setCrm({ ...crm, endpoint: e.target.value })} placeholder="https://seu-servidor/api/clientes" /></Campo>
          <Campo rotulo="Token do webhook (opcional)"><input className={entrada} type="password" autoComplete="off" value={crm.token} onChange={e => setCrm({ ...crm, token: e.target.value })} /></Campo>
        </div>
        <p className="text-xs text-stone-600">Contrato: GET ?action=health para teste; POST JSON {`{ action: "upsert_clients", idempotencyKeys, clientes }`} para sincronização confirmada no Mapa. Um adaptador backend encaminha ao HubSpot ou outro CRM.</p>
        <div className="flex flex-wrap gap-2"><Botao tipo="sec" disabled={testando} onClick={() => testar(() => testarConfiguracaoCRM(crm))}>Testar webhook</Botao><Botao onClick={() => { try { salvarConfiguracaoIA(api); salvarConfiguracaoCRM(crm); setIntegracaoErro(""); setIntegracaoMsg("Integrações salvas neste navegador."); } catch { setIntegracaoErro("Não foi possível salvar as configurações."); } }}>Salvar integrações</Botao></div>
        {integracaoErro && <p role="alert" className="text-sm text-rose-700">{integracaoErro}</p>}{integracaoMsg && <p role="status" className="text-sm text-emerald-700">{integracaoMsg}</p>}
        <Aviso>Não publique chaves privadas no bundle do frontend. Para produção, use um proxy backend com autenticação.</Aviso>
      </Cartao>
      <div className="mt-4 flex items-center gap-3">
        <Botao onClick={salvar} disabled={ocup}>{ocup ? "Salvando..." : "Salvar configurações"}</Botao>
        {ok && <span className="text-sm text-emerald-700">{ok}</span>}
        {erro && <span className="text-sm text-rose-700">{erro}</span>}
      </div>
    </>
  );
}
