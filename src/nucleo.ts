type Registro = { id: string; criado_em: string; atualizado_em: string };
export type ConfiguracaoIA = { apiKey: string; baseUrl: string; model: string };
export type ConfiguracaoCRM = { endpoint: string; token: string };
const PREFIXO = "app:reativacao-de-clientes-inativos:";
const agora = () => new Date().toISOString();
const novoId = () => globalThis.crypto?.randomUUID?.() ?? `reg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
function conferir(nome: string) { if (!/^[a-z0-9_]{1,40}$/.test(nome)) throw new Error("Nome de coleção inválido."); }
function ler<T extends Registro>(nome: string): T[] {
  try {
    const salvo = localStorage.getItem(PREFIXO + nome);
    if (salvo === null) return [];
    const lista: unknown = JSON.parse(salvo);
    if (!Array.isArray(lista) || lista.some(x => !x || typeof x !== "object" || typeof x.id !== "string" || !x.id)) throw new Error();
    return lista as T[];
  } catch { throw new Error("Não foi possível ler os dados locais. Os registros existentes foram preservados."); }
}
function gravar<T extends Registro>(nome: string, lista: T[]) {
  try { localStorage.setItem(PREFIXO + nome, JSON.stringify(lista)); }
  catch { throw new Error("O navegador não tem espaço disponível para guardar os dados."); }
}
export const db = {
  observar(callback: () => void) {
    const mudou = (ev: StorageEvent) => { if (!ev.key || ev.key.startsWith(PREFIXO)) callback(); };
    addEventListener("storage", mudou); return () => removeEventListener("storage", mudou);
  },
  colecao<T extends Registro>(nome: string) {
    return {
      listar: async (): Promise<T[]> => { conferir(nome); return ler<T>(nome); },
      obter: async (id: string): Promise<T | null> => { conferir(nome); return ler<T>(nome).find(x => x.id === id) ?? null; },
      criar: async (dados: Omit<T, keyof Registro> & Partial<Registro>): Promise<T> => {
        conferir(nome); const lista = ler<T>(nome); const agoraISO = agora();
        const item = { ...dados, id: novoId(), criado_em: agoraISO, atualizado_em: agoraISO } as T;
        lista.unshift(item); gravar(nome, lista); return item;
      },
      atualizar: async (id: string, dados: Partial<T>): Promise<T> => {
        conferir(nome); const lista = ler<T>(nome); const i = lista.findIndex(x => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista[i] = { ...lista[i], ...dados, id: lista[i].id, criado_em: lista[i].criado_em, atualizado_em: agora() };
        gravar(nome, lista); return lista[i];
      },
      remover: async (id: string): Promise<void> => {
        conferir(nome); const lista = ler<T>(nome); const i = lista.findIndex(x => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista.splice(i, 1); gravar(nome, lista);
      },
    };
  },
};
export const compartilhados = { colecao: db.colecao, observar: db.observar };
const KEY_IA = PREFIXO + "integracao:ia";
const KEY_CRM = PREFIXO + "integracao:crm";
export function lerConfiguracaoIA(): ConfiguracaoIA {
  let salva: Partial<ConfiguracaoIA> = {};
  try { salva = JSON.parse(localStorage.getItem(KEY_IA) ?? "{}"); } catch { /* fallback */ }
  return { apiKey: salva.apiKey ?? import.meta.env.VITE_OPENAI_API_KEY ?? "", baseUrl: salva.baseUrl ?? import.meta.env.VITE_OPENAI_BASE_URL ?? "https://api.openai.com/v1", model: salva.model ?? import.meta.env.VITE_OPENAI_MODEL ?? "gpt-4o-mini" };
}
export function salvarConfiguracaoIA(c: ConfiguracaoIA) { localStorage.setItem(KEY_IA, JSON.stringify(c)); }
async function chamarIA(payload: Record<string, unknown>, c = lerConfiguracaoIA()) {
  if (!c.apiKey.trim()) throw new Error("Configure uma API Key em Configurações. Campanhas e mensagens por regras continuam disponíveis.");
  const res = await fetch(`${c.baseUrl.replace(/\/+$/, "")}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${c.apiKey}` }, body: JSON.stringify({ ...payload, model: payload.model ?? c.model }) });
  if (!res.ok) throw new Error(`Falha na API de IA (${res.status}). Confira chave, URL base, modelo e CORS.`);
  return res.json() as Promise<unknown>;
}
export const ia = { perguntar: (pergunta: string, opcoes: Record<string, unknown>) => chamarIA(opcoes) };
export async function testarConfiguracaoIA(c = lerConfiguracaoIA()) {
  const r = await chamarIA({ messages: [{ role: "user", content: "Responda somente: conexão OK" }], max_tokens: 20 }, c) as { choices?: { message?: { content?: string } }[] };
  if (!r.choices?.[0]?.message?.content) throw new Error("A API respondeu, mas não retornou uma mensagem válida.");
  return "Conexão com o modelo confirmada.";
}
export function lerConfiguracaoCRM(): ConfiguracaoCRM {
  try { return JSON.parse(localStorage.getItem(KEY_CRM) ?? "{}"); } catch { return { endpoint: "", token: "" }; }
}
export function salvarConfiguracaoCRM(c: ConfiguracaoCRM) { localStorage.setItem(KEY_CRM, JSON.stringify(c)); }
export async function testarConfiguracaoCRM(c = lerConfiguracaoCRM()) {
  if (!c.endpoint.trim()) throw new Error("Informe um endpoint webhook para testar.");
  const url = new URL(c.endpoint); url.searchParams.set("action", "health");
  const res = await fetch(url, { headers: c.token ? { Authorization: `Bearer ${c.token}` } : {} });
  if (!res.ok) throw new Error(`Webhook respondeu ${res.status}. Confira endpoint, token e CORS.`);
  return "Webhook CRM respondeu com sucesso.";
}
export async function sincronizarClientesCRM(c: ConfiguracaoCRM, clientes: unknown[]) {
  if (!c.endpoint.trim()) throw new Error("Configure o webhook em Ajustes antes de sincronizar.");
  const res = await fetch(c.endpoint, { method: "POST", headers: { "Content-Type": "application/json", ...(c.token ? { Authorization: `Bearer ${c.token}` } : {}) }, body: JSON.stringify({ action: "upsert_clients", idempotencyKeys: clientes.map(x => (x as { id: string }).id), clientes }) });
  if (!res.ok) throw new Error(`CRM respondeu ${res.status}; os dados continuam no navegador.`);
  return "Clientes enviados ao webhook CRM.";
}
export const arquivos = {
  async enviar(arquivo: Blob): Promise<{ id: string; url: string }> {
    if (!arquivo?.type.startsWith("image/") || arquivo.type.includes("svg")) throw new Error("Envie uma imagem JPG, PNG, WebP ou GIF.");
    const url = await new Promise<string>((resolve, reject) => { const leitor = new FileReader(); leitor.onload = () => resolve(String(leitor.result)); leitor.onerror = () => reject(new Error("Não foi possível abrir a imagem.")); leitor.readAsDataURL(arquivo); });
    return { id: novoId(), url };
  },
  async apagar(_id: string) {},
};
