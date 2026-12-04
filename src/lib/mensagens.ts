import type { Cliente, Config } from "./tipos";

export type Sugestao = { pular: boolean; motivo: string; tipo: string; texto: string; porque: string };

const SAIR = " Se não quiser mais receber, responda SAIR.";
const primeiro = (n: string) => n.trim().split(" ")[0];

export function gerar(c: Cliente, toque: number, cfg: Config, variante = 0): Sugestao {
  const obs = (c.observacao || "").toLowerCase();
  if (/reclam|reembols|falec|faleceu|compra única|única compra/.test(obs)) {
    return { pular: true, motivo: "Observação indica que não deve receber campanha", tipo: "", texto: "", porque: "" };
  }
  const n = primeiro(c.nome);
  const emp = cfg.empresa || "nossa equipe";
  const item = c.ultimo_item ? c.ultimo_item.toLowerCase() : "o atendimento";
  const mudou = (cfg.mudou || "").trim();
  const base = c.faixa_valor === "alto" ? "atencao_especial" : c.faixa_tempo === "sumido" ? "porta_aberta" : c.num_compras >= 3 ? "rotina" : mudou ? "novidade" : "rotina";
  const lista = [base, "rotina", "porta_aberta", ...(mudou ? ["novidade"] : [])].filter((x, i, a) => a.indexOf(x) === i);
  const tipo = lista[variante % lista.length];
  const abre = `Oi, ${n}, aqui é da ${emp}.`;
  const T: Record<string, [string, string, string]> = {
    rotina: [
      `${abre} Da última vez você fez ${item}. Já está na hora de repetir?${SAIR}`,
      `${n}, passando de leve: quer que eu veja um horário de ${item} pra você?`,
      `Oi, ${n}! Se ainda quiser ${item}, é só responder aqui. Sem pressa.`,
    ],
    atencao_especial: [
      `${abre} Você é um cliente especial pra gente e queremos te dar prioridade na agenda. Posso reservar um horário pra você?${SAIR}`,
      `${n}, sua prioridade na agenda continua guardada. Quer que eu combine o melhor dia com o dono?`,
      `Oi, ${n}! Quando quiser voltar, é só me chamar por aqui.`,
    ],
    novidade: [
      `${abre} Novidade por aqui: ${mudou}. Quer saber mais?${SAIR}`,
      `${n}, sobre a novidade (${mudou}): posso te explicar rapidinho?`,
      `Oi, ${n}! Se a novidade te interessar, é só responder.`,
    ],
    porta_aberta: [
      `${abre} Faz bastante tempo desde ${item}. Ainda faz sentido pra você?${SAIR}`,
      `${n}, tudo bem por aí? Se ainda tiver interesse, responde "sim" que eu te ajudo.`,
      `Oi, ${n}! Deixo a porta aberta: quando precisar, é só chamar.`,
    ],
  };
  const porque: Record<string, string> = {
    rotina: "Cliente de hábito com o ciclo vencido: lembra o último item e pergunta se é hora de repetir.",
    atencao_especial: "Cliente de valor alto: oferece prioridade de agenda, sem desconto de cara.",
    novidade: "Usa só a novidade cadastrada em Configurações.",
    porta_aberta: "Está fora há bastante tempo: pergunta leve se ainda faz sentido.",
  };
  return { pular: false, motivo: "", tipo, texto: T[tipo][Math.min(toque, 3) - 1], porque: porque[tipo] };
}

export function classificar(texto: string) {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/\b(sair|pare|parar|remover)\b|nao quero mais/.test(t)) return "sair";
  if (/reclam|pessim|absurd|reembols|devolv|horrivel/.test(t)) return "reclamacao";
  if (/nao quero|sem interesse|nao tenho interesse/.test(t)) return "nao_quer";
  if (/\bsim\b|quero|vamos|horario|agendar|marcar|tenho interesse|pode ser/.test(t)) return "quer_voltar";
  if (/\?|quanto|valor|preco|como|qual/.test(t)) return "duvida";
  return "outro";
}

export function respostaSugerida(classe: string, nome: string) {
  const n = primeiro(nome);
  const R: Record<string, string> = {
    quer_voltar: `Que bom, ${n}! Qual dia e horário ficam melhores pra você?`,
    reclamacao: `Poxa, sinto muito, ${n}. Pode me contar o que aconteceu? Vou olhar isso pessoalmente.`,
    duvida: `Oi, ${n}! Vou te responder agora. Pode me contar um pouco mais do que você precisa?`,
    nao_quer: `Tudo bem, ${n}, obrigado por avisar. Fico à disposição quando quiser.`,
    sair: `Pronto, ${n}, você não vai mais receber mensagens nossas.`,
    outro: `Oi, ${n}! Obrigado pelo retorno. Como posso te ajudar?`,
  };
  return R[classe] || R.outro;
}

export const ROT_CLASSE: Record<string, string> = {
  quer_voltar: "Quer voltar",
  reclamacao: "Reclamação",
  duvida: "Dúvida",
  nao_quer: "Não quer",
  sair: "Pediu para sair",
  outro: "Outro",
};
